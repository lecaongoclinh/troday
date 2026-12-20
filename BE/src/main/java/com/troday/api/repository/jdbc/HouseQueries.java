package com.troday.api.repository.jdbc;

import com.troday.api.dto.OperationContext;
import com.troday.api.dto.PageResult;
import com.troday.api.entity.*;
import com.troday.api.repository.*;
import com.troday.api.repository.projection.*;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.*;

@Repository
public class HouseQueries {
    private final JdbcTemplate jdbc;
    private final WorkflowRepository support;

    public HouseQueries(JdbcTemplate jdbc, WorkflowRepository support) {
        this.jdbc = jdbc;
        this.support = support;
    }

    public PageResult<Long> findRentalHousesPageForList(
            List<Object> landlordId, OperationContext r) {
        return support.page(
                r,
                "FROM rental_houses h WHERE h.landlord_id=?",
                "h.id",
                "CONCAT_WS(' ',h.name,h.address)",
                "h.id DESC",
                landlordId,
                Map.of());
    }

    public Long updateRentalHouse(
            Long argument1,
            Long argument2,
            long argument3,
            Object argument4,
            Object argument5,
            Object argument6,
            Object argument7,
            Object argument8,
            Object argument9,
            Object argument10,
            Object argument11) {
        return support.procedure(
                "sp_update_rental_house",
                false,
                argument1,
                argument2,
                argument3,
                argument4,
                argument5,
                argument6,
                argument7,
                argument8,
                argument9,
                argument10,
                argument11);
    }

    public Long submitHouseVerification(
            Long argument1,
            Long argument2,
            String argument3,
            String argument4,
            LocalDate argument5,
            LocalDate argument6,
            String argument7) {
        return support.procedure(
                "sp_submit_house_verification",
                true,
                argument1,
                argument2,
                argument3,
                argument4,
                argument5,
                argument6,
                argument7);
    }

    public Long reviewHouseVerification(
            Long argument1, Long argument2, String argument3, String argument4, boolean argument5) {
        return support.procedure(
                "sp_review_house_verification",
                false,
                argument1,
                argument2,
                argument3,
                argument4,
                argument5);
    }

    public Long reviewHouseVerification2(Long argument1, Long argument2, String argument3) {
        return support.procedure(
                "sp_review_house_verification",
                false,
                argument1,
                argument2,
                "REVOKE",
                argument3,
                false);
    }

    public List<Map<String, Object>> findVEffectiveHouseVerificationsForRentalRight(Long houseId) {
        return jdbc.queryForList(
                "SELECT * FROM v_effective_house_verifications WHERE house_id=?", houseId);
    }

    public Long setRoomCapacity(Long argument1, int argument2, Long argument3) {
        return support.procedure("sp_set_room_capacity", false, argument1, argument2, argument3);
    }

    public List<Map<String, Object>> findRoomTenantsForRoomResidents(Long roomId) {
        return jdbc.queryForList(
                "SELECT id,contract_id AS contractId,room_id AS roomId,tenant_id AS"
                    + " tenantId,full_name AS fullName,status,move_in_date AS"
                    + " moveInDate,move_out_date AS moveOutDate FROM room_tenants WHERE room_id=?",
                roomId);
    }

    public List<Map<String, Object>> findHouseServicesForRoomServices(Long houseServicesId) {
        return jdbc.queryForList(
                "SELECT h.id,h.name,h.unit,COALESCE(rs.unit_price_override,h.default_unit_price) AS"
                    + " unitPrice,COALESCE(rs.calculation_method_override,h.default_calculation_method)"
                    + " AS calculationMethod FROM house_services h JOIN rooms r ON"
                    + " r.house_id=h.house_id LEFT JOIN room_services rs ON rs.room_id=r.id AND"
                    + " rs.house_service_id=h.id WHERE r.id=? AND h.is_active=TRUE AND"
                    + " COALESCE(rs.is_active,TRUE)=TRUE",
                houseServicesId);
    }

    public boolean existsContractsForApplyRoom(Long roomId) {
        return support.exists(
                "SELECT r.id FROM rooms r WHERE r.id=? AND (EXISTS (SELECT id FROM contracts c"
                        + " WHERE c.room_id=r.id AND c.status IN"
                        + " ('DRAFT','PENDING_CONFIRMATION','CONFIRMED','ACTIVE')) OR EXISTS"
                        + " (SELECT id FROM room_tenants rt WHERE rt.room_id=r.id AND rt.status='ACTIVE'))",
                roomId);
    }

    public Long findRentalHousesForHouse(Long rentalHousesId) {
        return jdbc.queryForObject(
                "SELECT row_version FROM rental_houses WHERE id=?", Long.class, rentalHousesId);
    }

    public Long countRoomTenantsForRoom(Long roomId, Long roomIdArgument) {
        return jdbc.queryForObject(
                "SELECT (SELECT COUNT(*) FROM room_tenants rt JOIN contracts c ON"
                    + " c.id=rt.contract_id WHERE rt.room_id=? AND (rt.status='ACTIVE' OR"
                    + " rt.status='PLANNED' AND c.status IN"
                    + " ('DRAFT','PENDING_CONFIRMATION','CONFIRMED','ACTIVE')))+(SELECT COUNT(*)"
                    + " FROM occupant_join_requests j JOIN contracts c ON c.id=j.contract_id WHERE"
                    + " c.room_id=? AND j.status='APPROVED' AND"
                    + " j.hold_expires_at>UTC_TIMESTAMP(6))",
                Long.class,
                roomId,
                roomIdArgument);
    }

    public List<Map<String, Object>> findHouseVerificationDocumentsForVerification(
            Long verificationId) {
        return jdbc.queryForList(
                "SELECT file_id AS fileId,document_type AS documentType FROM"
                        + " house_verification_documents WHERE verification_id=?",
                verificationId);
    }

    public String findRentalHouseVerificationsForVerification(Long rentalHouseVerificationsId) {
        return jdbc.queryForObject(
                "SELECT house_snapshot FROM rental_house_verifications WHERE id=?",
                String.class,
                rentalHouseVerificationsId);
    }
}
