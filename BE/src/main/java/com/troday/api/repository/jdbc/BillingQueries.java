package com.troday.api.repository.jdbc;

import com.troday.api.dto.OperationContext;
import com.troday.api.dto.PageResult;
import com.troday.api.entity.*;
import com.troday.api.repository.*;
import com.troday.api.repository.projection.*;
import com.troday.api.repository.projection.BillingServiceData.*;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.math.*;
import java.time.*;
import java.util.*;

@Repository
public class BillingQueries {
    private final JdbcTemplate jdbc;
    private final WorkflowRepository support;

    public BillingQueries(JdbcTemplate jdbc, WorkflowRepository support) {
        this.jdbc = jdbc;
        this.support = support;
    }

    private static final String INVOICE_SCOPE =
            """
            FROM invoices i JOIN contracts c ON c.id=i.contract_id
            JOIN rooms r ON r.id=i.room_id
            WHERE ((? = 1 AND c.landlord_id=?) OR
                   (i.status <> 'DRAFT' AND (c.viewing_tenant_id=? OR EXISTS(
                       SELECT 1 FROM room_tenants m
                       WHERE m.id=i.payer_room_tenant_id AND m.tenant_id=?))))
            """;
    private static final String INVOICE_SEARCH =
            "CONCAT_WS(' ',c.contract_number,CONCAT('HĐ-',i.id),i.billing_period,r.room_number)";
    private static final String INVOICE_STATUS =
            "CASE WHEN i.status='UNPAID' AND i.due_date<DATE(UTC_TIMESTAMP()+INTERVAL 7 HOUR)"
                    + " THEN 'OVERDUE' ELSE i.status END";
    private static final Map<String, String> INVOICE_FILTERS = Map.of(
            "status", INVOICE_STATUS,
            "houseId", "c.house_id",
            "contractId", "i.contract_id",
            "roomId", "i.room_id",
            "period", "i.billing_period");

    private static List<Object> invoiceAccess(OperationContext r) {
        Long me = r.actor().requireUserId();
        // Tenant mode can only narrow access, including for accounts that also own rentals.
        int includeOwned = "tenant".equalsIgnoreCase(r.parameter("audience")) ? 0 : 1;
        return List.of(includeOwned, me, me, me);
    }

    public boolean canReadInvoice(OperationContext r, Long id) {
        List<Object> args = new ArrayList<>(invoiceAccess(r));
        args.add(id);
        return support.exists("SELECT 1 " + INVOICE_SCOPE + " AND i.id=?", args.toArray());
    }

    public PageResult<Long> findInvoicesPageForInvoiceList(OperationContext r) {
        return support.page(
                r, INVOICE_SCOPE, "i.id", INVOICE_SEARCH, "i.id DESC",
                invoiceAccess(r), INVOICE_FILTERS);
    }

    public InvoiceSummary invoiceSummary(OperationContext r) {
        // The status tabs narrow the table only. Keep both balances for the same house/search.
        List<Object> args = new ArrayList<>(invoiceAccess(r));
        String scope = WorkflowRepository.filteredFrom(
                r.withParameter("status", null), INVOICE_SCOPE, INVOICE_SEARCH, args, INVOICE_FILTERS);
        String sql = """
                SELECT COUNT(*) AS invoice_count,
                       COUNT(CASE WHEN v.state='PAID' THEN 1 END) AS paid_count,
                       COUNT(CASE WHEN v.state IN ('UNPAID','OVERDUE') THEN 1 END) AS outstanding_count,
                       COUNT(CASE WHEN v.state='OVERDUE' THEN 1 END) AS overdue_count,
                       COALESCE(SUM(CASE WHEN v.state='PAID' THEN t.total_amount END),0) AS paid_total,
                       COALESCE(SUM(CASE WHEN v.state IN ('UNPAID','OVERDUE') THEN t.total_amount END),0) AS outstanding_total
                FROM (SELECT i.id, %s AS state %s) v
                JOIN invoice_totals t ON t.invoice_id=v.id
                """.formatted(INVOICE_STATUS, scope);
        return jdbc.queryForObject(sql, (row, ignored) -> new InvoiceSummary(
                row.getLong("invoice_count"), row.getLong("paid_count"),
                row.getLong("outstanding_count"), row.getLong("overdue_count"),
                row.getBigDecimal("paid_total"), row.getBigDecimal("outstanding_total")),
                args.toArray());
    }

    public List<InvoicePayer> findRoomTenantsForPreview(Long contractId) {
        return jdbc.query(
                """
SELECT id, full_name FROM room_tenants WHERE contract_id=? AND status='ACTIVE' ORDER BY id
""",
                (row, ignored) -> new InvoicePayer(row.getLong("id"), row.getString("full_name")),
                contractId);
    }

    public record Reading(Long itemId, BigDecimal value) {}

    public Map<Long, Reading> previousReadings(Long contractId, Long roomId, LocalDate period) {
        return jdbc.query(
                """
                SELECT item.room_service_id, item.id, item.current_reading
                FROM invoices i JOIN invoice_items item ON item.invoice_id=i.id
                WHERE i.contract_id=? AND i.room_id=? AND i.billing_period=?
                  AND i.status IN ('UNPAID','OVERDUE','PAID')
                  AND item.item_type='SERVICE' AND item.calculation_method_snapshot='METERED'
                  AND item.current_reading IS NOT NULL
                """,
                rs -> {
                    Map<Long, Reading> readings = new HashMap<>();
                    while (rs.next()) readings.put(rs.getLong(1),
                            new Reading(rs.getLong(2), rs.getBigDecimal(3)));
                    return readings;
                },
                contractId, roomId, period.minusMonths(1));
    }

    public List<BillableRoom> findContractsForInvoiceBatchPreview(
            LocalDate billingPeriod, Long houseId, Long landlordId) {
        return jdbc.query(
                """
SELECT c.id AS contract_id, r.id AS room_id, r.room_number, c.contract_number,
       i.id AS invoice_id, t.total_amount AS invoice_total,
       CASE WHEN i.status='UNPAID' AND i.due_date<DATE(UTC_TIMESTAMP()+INTERVAL 7 HOUR)
            THEN 'OVERDUE' ELSE i.status END AS invoice_status
FROM contracts c JOIN rooms r ON r.id=c.room_id
LEFT JOIN invoices i ON i.contract_id=c.id AND i.billing_period=? AND i.status<>'CANCELLED'
LEFT JOIN invoice_totals t ON t.invoice_id=i.id
WHERE c.house_id=? AND c.landlord_id=? AND c.status='ACTIVE'
  AND (i.id IS NULL OR EXISTS (
      SELECT 1 FROM invoice_items line
      WHERE line.invoice_id=i.id AND line.calculation_method_snapshot='METERED'
  ))
ORDER BY r.room_number, c.id
""",
                (row, ignored) ->
                        new BillableRoom(
                                row.getLong("contract_id"),
                                row.getLong("room_id"),
                                row.getString("room_number"),
                                row.getString("contract_number"),
                                row.getObject("invoice_id", Long.class),
                                row.getString("invoice_status"),
                                row.getBigDecimal("invoice_total")),
                billingPeriod,
                houseId,
                landlordId);
    }
}
