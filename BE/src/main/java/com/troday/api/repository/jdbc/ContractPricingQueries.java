package com.troday.api.repository.jdbc;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

@Repository
public class ContractPricingQueries {
    private final JdbcTemplate jdbc;

    public ContractPricingQueries(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public record ServiceTerm(
            long roomServiceId,
            long houseServiceId,
            String name,
            String unit,
            String calculationMethod,
            BigDecimal unitPrice) {}

    public record RatePeriod(
            long revisionId, LocalDate from, LocalDate until, BigDecimal rent, String services) {}

    public List<ServiceTerm> offeredServices(Long roomId) {
        return jdbc.query(
                """
                SELECT room_service_id, house_service_id, name, unit, calculation_method, unit_price
                FROM active_room_services WHERE room_id=? ORDER BY room_service_id
                """,
                (rs, i) -> new ServiceTerm(rs.getLong(1), rs.getLong(2), rs.getString(3),
                        rs.getString(4), rs.getString(5), rs.getBigDecimal(6)),
                roomId);
    }

    public Map<Long, Long> serviceIdentities(Long roomId) {
        return jdbc.query(
                "SELECT id, house_service_id FROM room_services WHERE room_id=?",
                rs -> {
                    Map<Long, Long> identities = new HashMap<>();
                    while (rs.next()) identities.put(rs.getLong(1), rs.getLong(2));
                    return identities;
                },
                roomId);
    }

    // Approval of a renewal can precede its price change. Only applied revisions
    // (including imported originals without applied_at) belong to this timeline.
    public List<RatePeriod> periods(Long contractId, LocalDate from, LocalDate until) {
        return jdbc.query(
                """
                WITH history AS (
                    SELECT r.id, r.revision_number, r.rent_amount, r.service_terms_snapshot, r.end_date,
                           COALESCE(CAST(x.proposal_snapshot->>'$.priceFrom' AS DATE),
                                    r.effective_from) AS starts
                    FROM contract_revisions r
                    LEFT JOIN contract_change_requests x ON x.contract_id=r.contract_id
                        AND x.proposed_revision_id=r.id AND x.type='RENEWAL' AND x.status='COMPLETED'
                    WHERE r.contract_id=? AND r.status IN ('IMPORTED','CONFIRMED','SUPERSEDED')
                      AND (r.applied_at IS NOT NULL
                           OR (r.kind='PAPER_IMPORT' AND r.document_file_id IS NOT NULL))
                ), periods AS (
                    SELECT *, LEAD(starts) OVER (ORDER BY starts, revision_number) AS next_start
                    FROM history
                )
                SELECT id, starts, end_date, rent_amount, service_terms_snapshot
                FROM periods WHERE starts<=? AND end_date>=?
                    AND (next_start IS NULL OR (next_start>? AND next_start>starts))
                ORDER BY starts DESC
                """,
                (rs, i) -> new RatePeriod(rs.getLong(1), rs.getObject(2, LocalDate.class),
                        rs.getObject(3, LocalDate.class), rs.getBigDecimal(4), rs.getString(5)),
                contractId, until, from, from);
    }
}
