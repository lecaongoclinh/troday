package com.troday.api.repository.jdbc;

import com.troday.api.entity.*;
import com.troday.api.repository.*;
import com.troday.api.repository.projection.*;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.sql.Statement;
import java.time.*;
import java.util.*;

@Repository
public class ContractChangeQueries {
    private final JdbcTemplate jdbc;
    private final WorkflowRepository support;

    public ContractChangeQueries(JdbcTemplate jdbc, WorkflowRepository support) {
        this.jdbc = jdbc;
        this.support = support;
    }

    public boolean existsRoomsForSetTransferTerms(Long roomsId, Long landlordId) {
        return support.exists(
                """
                SELECT r.id FROM rooms r JOIN rental_houses h ON h.id=r.house_id
                WHERE r.id=? AND h.landlord_id=?
                """,
                roomsId,
                landlordId);
    }

    public Long findContractRevisionsForDecision(Long contractId) {
        return jdbc.queryForObject(
                "SELECT COALESCE(MAX(revision_number),0)+1 FROM contract_revisions WHERE"
                        + " contract_id=?",
                Long.class,
                contractId);
    }

    public Long insertContractRevisionsForDecision(
            Long version,
            Long owner,
            LocalDate end,
            ContractChangeRequest change,
            Contract contract,
            BigDecimal rent,
            String services) {
        var keys = new GeneratedKeyHolder();
        jdbc.update(
                connection -> {
                    var statement =
                            connection.prepareStatement(
                                    """
INSERT INTO contract_revisions(contract_id,revision_number,template_id,created_by_id,kind,status,start_date,end_date,
    effective_from,rent_amount,deposit_amount,content,members_snapshot,service_terms_snapshot,representative_room_tenant_id,
    landlord_confirmed_by_id,landlord_confirmed_at,sent_at)
SELECT contract_id,?,template_id,?,'RENEWAL','PENDING_CONFIRMATION',start_date,?,?,?,deposit_amount,
    CONCAT('Phụ lục gia hạn hợp đồng. Giá thuê và bảng dịch vụ của phiên bản này áp dụng từ ',
        DATE_FORMAT(DATE_ADD(end_date, INTERVAL 1 DAY), '%d/%m/%Y'),
        '. Các điều khoản khác của phiên bản ',revision_number,' giữ nguyên.'),
    members_snapshot,?,
    ?,?,UTC_TIMESTAMP(6),UTC_TIMESTAMP(6) FROM contract_revisions WHERE id=?
""",
                                    Statement.RETURN_GENERATED_KEYS);
                    statement.setObject(1, version);
                    statement.setObject(2, owner);
                    statement.setObject(3, end);
                    statement.setObject(4, change.getRequestedEffectiveDate());
                    statement.setBigDecimal(5, rent);
                    statement.setString(6, services);
                    statement.setObject(7, change.getRepresentativeRoomTenantId());
                    statement.setObject(8, owner);
                    statement.setObject(9, contract.getCurrentRevisionId());
                    return statement;
                },
                keys);
        return keys.getKey().longValue();
    }

    public int updateContractRevisionsForConfirm(
            Long tenantConfirmedById,
            LocalDateTime tenantConfirmedAt,
            Long contractRevisionsId,
            Long contractId,
            Object contractRevisionsStatus) {
        return jdbc.update(
                """
UPDATE contract_revisions SET status='CONFIRMED',tenant_confirmed_by_id=?,tenant_confirmed_at=?
WHERE id=? AND contract_id=? AND status=?
""",
                tenantConfirmedById,
                tenantConfirmedAt,
                contractRevisionsId,
                contractId,
                contractRevisionsStatus);
    }

    public Long applyContractChange(Long argument1, Long argument2) {
        return support.procedure("sp_apply_contract_change", true, argument1, argument2);
    }

    public List<Map<String, Object>> countRoomTenantsForTransferOptions(
            Long contractId, Long landlordId, Long contractIdArgument, Long argument4) {
        return jdbc.queryForList(
                "SELECT r.id AS roomId,r.house_id AS houseId,r.room_number AS"
                    + " code,r.area,r.rent_price AS rentAmount,r.deposit_amount AS"
                    + " depositAmount,r.max_occupants AS capacity,(SELECT COUNT(*) FROM"
                    + " room_tenants WHERE contract_id=? AND status IN ('ACTIVE','PLANNED')) AS"
                    + " openMemberCount FROM rooms r JOIN rental_houses h ON h.id=r.house_id JOIN"
                    + " v_effective_house_verifications v ON v.house_id=h.id WHERE h.landlord_id=?"
                    + " AND r.id<>? AND r.status='AVAILABLE' AND r.max_occupants>=(SELECT COUNT(*)"
                    + " FROM room_tenants WHERE contract_id=? AND status IN ('ACTIVE','PLANNED'))"
                    + " AND NOT EXISTS(SELECT 1 FROM contracts c2 WHERE c2.room_id=r.id AND"
                    + " c2.status IN ('DRAFT','PENDING_CONFIRMATION','CONFIRMED','ACTIVE'))",
                contractId,
                landlordId,
                contractIdArgument,
                argument4);
    }
}
