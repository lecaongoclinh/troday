package com.troday.api.repository.jdbc;

import com.troday.api.dto.OperationContext;
import com.troday.api.dto.PageResult;
import com.troday.api.dto.account.ApplicantIdentifier;
import com.troday.api.entity.*;
import com.troday.api.repository.*;
import com.troday.api.repository.projection.*;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.*;
import java.util.*;

@Repository
public class ResidentQueries {
    private final JdbcTemplate jdbc;
    private final WorkflowRepository support;

    public ResidentQueries(JdbcTemplate jdbc, WorkflowRepository support) {
        this.jdbc = jdbc;
        this.support = support;
    }

    public PageResult<Long> findRoomTenantsPageForResidents(
            List<Object> landlordId, OperationContext r) {
        return support.page(
                r,
                "FROM room_tenants m JOIN contracts c ON c.id=m.contract_id WHERE c.landlord_id=?",
                "m.id",
                "CONCAT_WS(' ',m.full_name,m.phone_number,m.identity_number)",
                "m.id DESC",
                landlordId,
                Map.of(
                        "status",
                        "m.status",
                        "roomId",
                        "m.room_id",
                        "houseId",
                        "c.house_id",
                        "contractId",
                        "m.contract_id"));
    }

    public boolean existsRoomTenantsForCreateJoin(Long tenantId, Long contractId) {
        return support.exists(
                "SELECT id FROM room_tenants WHERE tenant_id=? AND (status='ACTIVE' OR"
                        + " (contract_id=? AND status='PLANNED'))",
                tenantId,
                contractId);
    }

    public int updateOccupantJoinRequestsForCreateJoin(Long contractId, Long applicantId) {
        return jdbc.update(
                "UPDATE occupant_join_requests SET status='EXPIRED' WHERE contract_id=? AND"
                    + " applicant_id=? AND status='APPROVED' AND hold_expires_at<=UTC_TIMESTAMP(6)",
                contractId,
                applicantId);
    }

    public Long findTenantsForFindJoinApplicant(ApplicantIdentifier identifier, Object value) {
        String column =
                switch (identifier) {
                    case USER_ID -> "u.id";
                    case EMAIL -> "u.email";
                    case PHONE -> "u.phone_number";
                };

        return jdbc
                .queryForList(
                        "SELECT t.id FROM tenants t JOIN users u ON u.id=t.id WHERE"
                                + " u.status='ACTIVE' AND "
                                + column
                                + "=?",
                        Long.class,
                        value)
                .stream()
                .findFirst()
                .orElse(null);
    }

    public Long approveOccupantJoin(Long argument1, Long argument2) {
        return support.procedure("sp_approve_occupant_join", false, argument1, argument2);
    }

    public Long cancelJoinHold(Long argument1, Long argument2, String argument3) {
        return support.procedure("sp_cancel_join_hold", false, argument1, argument2, argument3);
    }

    public Long completeOccupantJoin(Long argument1, Long argument2) {
        return support.procedure("sp_complete_occupant_join", false, argument1, argument2);
    }

    public Long moveOut(Long argument1, Long argument2, LocalDate argument3, Long argument4) {
        return support.procedure("sp_move_out", false, argument1, argument2, argument3, argument4);
    }

    public String findRoomsForMoveOut(Long roomsId) {
        return jdbc.queryForObject("SELECT status FROM rooms WHERE id=?", String.class, roomsId);
    }

    public boolean existsUsersForCandidates(Long usersId) {
        return support.exists("SELECT id FROM users WHERE id=? AND status='ACTIVE'", usersId);
    }

    public Long handoverRepresentative(
            Long argument1,
            Long argument2,
            Long argument3,
            Long argument4,
            String argument5,
            boolean argument6) {
        return support.procedure(
                "sp_handover_representative",
                false,
                argument1,
                argument2,
                argument3,
                argument4,
                argument5,
                argument6);
    }

    public String findRoomTenantsForMember(Long roomTenantsId) {
        return jdbc.queryForObject(
                "SELECT identity_number FROM room_tenants WHERE id=?", String.class, roomTenantsId);
    }

    public boolean existsContractsForMember(Long contractsId, Long representativeRoomTenantId) {
        return support.exists(
                "SELECT id FROM contracts WHERE id=? AND representative_room_tenant_id=?",
                contractsId,
                representativeRoomTenantId);
    }

    public Map<String, Object> findContractsForJoin(Long contractsId, Long contractsIdArgument) {
        return jdbc.queryForMap(
                """
SELECT c.landlord_id AS landlordId, r.room_number AS roomCode, h.name AS houseName,
       c.contract_number AS contractNumber, u.full_name AS applicantName
FROM contracts c JOIN rooms r ON r.id=c.room_id JOIN rental_houses h ON h.id=c.house_id
JOIN users u ON u.id=? WHERE c.id=?
""",
                contractsId,
                contractsIdArgument);
    }
}
