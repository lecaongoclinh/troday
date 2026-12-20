package com.troday.api.repository.jdbc;

import com.troday.api.repository.*;
import com.troday.api.repository.projection.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.*;

@Repository
public class ExpiryQueries {
    private final JdbcTemplate jdbc;
    private final WorkflowRepository support;

    public ExpiryQueries(JdbcTemplate jdbc, WorkflowRepository support) {
        this.jdbc = jdbc;
        this.support = support;
    }

    public int updateRoomViewingProposalsForExpire() {
        return jdbc.update(
                "UPDATE room_viewing_proposals SET status='EXPIRED',expired_at=UTC_TIMESTAMP(6)"
                        + " WHERE status='PENDING' AND starts_at<=UTC_TIMESTAMP(6)");
    }

    public int updateOccupantJoinRequestsForExpire() {
        return jdbc.update(
                "UPDATE occupant_join_requests SET status='EXPIRED' WHERE status='APPROVED' AND"
                        + " hold_expires_at<=UTC_TIMESTAMP(6)");
    }

    public int updateContractChangeRequestsForExpire() {
        return jdbc.update(
                "UPDATE contract_change_requests SET status='EXPIRED' WHERE"
                    + " status='APPROVED_WAITING_CONFIRMATION' AND expires_at<=UTC_TIMESTAMP(6)");
    }

    public int createContractExpiryReminders() {
        return jdbc.update(
                "INSERT IGNORE INTO notifications"
                    + " (user_id,type,title,content,resource_type,resource_id,event_key)"
                    + " SELECT x.user_id,'CONTRACT_EXPIRING','Hợp đồng sắp hết hạn',"
                    + " CONCAT('Hợp đồng ',x.contract_number,' sẽ hết hạn ngày ',"
                    + " DATE_FORMAT(x.end_date,'%d/%m/%Y'),"
                    + " '. Vui lòng hoàn tất gia hạn hoặc chuẩn bị trả phòng.'),"
                    + " 'CONTRACT',x.contract_id,"
                    + " CONCAT('contract-expiry-reminder:',x.contract_id,':',"
                    + " DATE_FORMAT(x.end_date,'%Y%m%d'))"
                    + " FROM ("
                    + " SELECT c.id AS contract_id,c.contract_number,c.end_date,"
                    + " c.landlord_id AS user_id FROM contracts c WHERE c.status='ACTIVE'"
                    + " UNION"
                    + " SELECT c.id AS contract_id,c.contract_number,c.end_date,"
                    + " rt.tenant_id AS user_id FROM contracts c"
                    + " JOIN room_tenants rt ON rt.contract_id=c.id AND rt.status='ACTIVE'"
                    + " WHERE c.status='ACTIVE' AND rt.tenant_id IS NOT NULL"
                    + " ) x JOIN users u ON u.id=x.user_id AND u.status='ACTIVE'"
                    + " WHERE x.end_date=DATE(UTC_TIMESTAMP()+INTERVAL 7 HOUR)+INTERVAL 1 DAY");
    }

    public List<Long> findContractsPastEndDate() {
        return jdbc.queryForList(
                "SELECT id FROM contracts WHERE status='ACTIVE'"
                        + " AND end_date<DATE(UTC_TIMESTAMP()+INTERVAL 7 HOUR)"
                        + " ORDER BY id LIMIT 200",
                Long.class);
    }

    public void expireRentalContract(Long contractId) {
        support.procedure("sp_expire_rental_contract", false, contractId);
    }

    public int updateInvoicesForExpire() {
        return jdbc.update(
                "UPDATE invoices SET status='OVERDUE' WHERE status='UNPAID' AND"
                        + " due_date<DATE(UTC_TIMESTAMP()+INTERVAL 7 HOUR)");
    }

    public int updateAuthSessionsForExpire() {
        return jdbc.update(
                "UPDATE auth_sessions SET revoked_at=UTC_TIMESTAMP(6),revocation_reason='EXPIRED'"
                        + " WHERE revoked_at IS NULL AND expires_at<=UTC_TIMESTAMP(6)");
    }

    public List<Long> findFilesForExpire() {
        return jdbc.queryForList(
                "SELECT id FROM files WHERE status='STAGED' AND expires_at<=UTC_TIMESTAMP(6)",
                Long.class);
    }

    public int updateFilesForExpire(Long filesId) {
        return jdbc.update(
                "UPDATE files SET status='DELETED',deleted_at=UTC_TIMESTAMP(6) WHERE id=? AND"
                    + " report_id IS NULL AND chat_message_id IS NULL AND landlord_verification_id"
                    + " IS NULL",
                filesId);
    }
}
