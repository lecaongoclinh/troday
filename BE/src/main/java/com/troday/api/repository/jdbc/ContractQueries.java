package com.troday.api.repository.jdbc;

import com.troday.api.dto.OperationContext;
import com.troday.api.dto.PageResult;
import com.troday.api.entity.*;
import com.troday.api.repository.*;
import com.troday.api.repository.projection.*;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Repository
public class ContractQueries {
    private final JdbcTemplate jdbc;
    private final WorkflowRepository support;

    public ContractQueries(JdbcTemplate jdbc, WorkflowRepository support) {
        this.jdbc = jdbc;
        this.support = support;
    }

    public PageResult<Long> findContractsPageForList(List<Object> landlordId, OperationContext r) {
        return support.page(
                r,
                "FROM contracts c WHERE (c.landlord_id=? OR EXISTS(SELECT 1 FROM room_tenants m"
                        + " WHERE m.contract_id=c.id AND m.tenant_id=?))",
                "c.id",
                "c.contract_number",
                "c.id DESC",
                landlordId,
                Map.of("status", "c.status", "roomId", "c.room_id", "houseId", "c.house_id"));
    }

    public record DisplayInfo(
            String houseName, String roomCode, String houseAddress, String landlordName) {}

    public Map<Long, DisplayInfo> displayInfoForContracts(List<Long> contractIds) {
        if (contractIds.isEmpty()) return Map.of();
        String placeholders = String.join(",", Collections.nCopies(contractIds.size(), "?"));
        Map<Long, DisplayInfo> result = new HashMap<>();
        jdbc.query(
                "SELECT c.id, h.name, r.room_number, h.address, u.full_name FROM contracts c"
                        + " JOIN rental_houses h ON h.id = c.house_id"
                        + " JOIN rooms r ON r.id = c.room_id AND r.house_id = h.id"
                        + " LEFT JOIN users u ON u.id = c.landlord_id"
                        + " WHERE c.id IN (" + placeholders + ")",
                row -> {
                    result.put(row.getLong("id"), new DisplayInfo(
                            row.getString("name"), row.getString("room_number"),
                            row.getString("address"), row.getString("full_name")));
                },
                contractIds.toArray());
        return result;
    }

    public boolean existsContractTemplatesForCreate(Long contractTemplatesId) {
        return support.exists(
                "SELECT id FROM contract_templates WHERE id=? AND active=TRUE",
                contractTemplatesId);
    }

    public void checkContractTenants(String tenantIds, LocalDate start, LocalDate end, Long contractId) {
        jdbc.update("CALL sp_check_contract_tenants(?, ?, ?, ?)", tenantIds, start, end, contractId);
    }

    public Long createRentalContract(
            Long argument1,
            Long argument2,
            String argument3,
            LocalDate argument4,
            LocalDate argument5,
            BigDecimal argument6,
            BigDecimal argument7,
            String argument8,
            Long argument9,
            String argument10) {
        return support.procedure(
                "sp_create_rental_contract",
                true,
                argument1,
                argument2,
                argument3,
                argument4,
                argument5,
                argument6,
                argument7,
                argument8,
                argument9,
                argument10);
    }

    public Long countRoomViewingRequestsForContractImpact(Long roomId) {
        return jdbc.queryForObject(
                "SELECT COUNT(*) FROM room_viewing_requests WHERE room_id=? AND status='SCHEDULED'",
                Long.class,
                roomId);
    }

    public Long countRoomViewingProposalsForContractImpact(Long roomId) {
        return jdbc.queryForObject(
                "SELECT COUNT(*) FROM room_viewing_proposals WHERE room_id=? AND status='PENDING'"
                        + " AND starts_at>UTC_TIMESTAMP(6)",
                Long.class,
                roomId);
    }

    public Long countRoomViewingProposalsForContractImpact2(Long roomId) {
        return jdbc.queryForObject(
                "SELECT COUNT(*) FROM room_viewing_proposals WHERE room_id=? AND status='PENDING'"
                        + " AND starts_at<=UTC_TIMESTAMP(6)",
                Long.class,
                roomId);
    }

    public Long confirmMoveIn(
            Long argument1, String argument2, LocalDate argument3, Long argument4) {
        return support.procedure(
                "sp_confirm_move_in", false, argument1, argument2, argument3, argument4);
    }

    public Long cancelContract(Long argument1, Long argument2, String argument3) {
        return support.procedure("sp_cancel_contract", false, argument1, argument2, argument3);
    }

    public Long cancelPlannedMember(
            Long argument1, Long argument2, Long argument3, String argument4) {
        return support.procedure(
                "sp_cancel_planned_member", false, argument1, argument2, argument3, argument4);
    }

    public List<Map<String, Object>> lockRoomsForImportPaper(Long roomsId) {
        return jdbc.queryForList("SELECT id FROM rooms WHERE id=? FOR UPDATE", roomsId);
    }

    public int updateContractRevisionsForImportPaper(
            Long documentFileId, Long contractRevisionsId) {
        return jdbc.update(
                "UPDATE contract_revisions SET document_file_id=? WHERE id=?",
                documentFileId,
                contractRevisionsId);
    }

    public int updateRoomTenantsForImportPaper(
            LocalDate moveInDate, Long moveInConfirmedById, Long roomTenantsId) {
        return jdbc.update(
                "UPDATE room_tenants SET"
                    + " status='ACTIVE',move_in_date=?,move_in_confirmed_by_id=?,move_in_confirmed_at=UTC_TIMESTAMP(6)"
                    + " WHERE id=?",
                moveInDate,
                moveInConfirmedById,
                roomTenantsId);
    }

    public int updateContractsForImportPaper(Long contractsId) {
        return jdbc.update(
                "UPDATE contracts SET status='ACTIVE',activated_at=UTC_TIMESTAMP(6) WHERE id=?",
                contractsId);
    }

    public int updateRoomsForImportPaper(Object roomsStatus, Long roomsId) {
        return jdbc.update("UPDATE rooms SET status=? WHERE id=?", roomsStatus, roomsId);
    }

    public LocalDateTime findContractsForContract(Long contractsId) {
        return jdbc.queryForObject(
                "SELECT activated_at FROM contracts WHERE id=?", LocalDateTime.class, contractsId);
    }

    public LocalDateTime findContractsForContract2(Long contractsId) {
        return jdbc.queryForObject(
                "SELECT closed_at FROM contracts WHERE id=?", LocalDateTime.class, contractsId);
    }

    public Map<String, Object> findContractTemplatesForRevision(Long contractTemplatesId) {
        return jdbc.queryForMap(
                "SELECT name AS templateName,version AS templateVersion FROM contract_templates"
                        + " WHERE id=?",
                contractTemplatesId);
    }
}
