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
