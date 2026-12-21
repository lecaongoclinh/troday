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

    public PageResult<Long> findInvoicesPageForInvoiceList(
            List<Object> landlordId, OperationContext r) {
        return support.page(
                r,
                "FROM invoices i JOIN contracts c ON c.id=i.contract_id WHERE (c.landlord_id=? OR"
                        + " c.viewing_tenant_id=? OR EXISTS(SELECT 1 FROM room_tenants m WHERE"
                        + " m.id=i.payer_room_tenant_id AND m.tenant_id=?))",
                "i.id",
                "CONCAT_WS(' ',c.contract_number,i.id,i.billing_period)",
                "i.id DESC",
                landlordId,
                Map.of(
                        "status",
                        "CASE WHEN i.status='UNPAID' AND i.due_date<DATE(UTC_TIMESTAMP()+INTERVAL 7"
                                + " HOUR) THEN 'OVERDUE' ELSE i.status END",
                        "contractId",
                        "i.contract_id",
                        "roomId",
                        "i.room_id",
                        "period",
                        "i.billing_period"));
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
       i.id AS invoice_id,
       CASE WHEN i.status='UNPAID' AND i.due_date<DATE(UTC_TIMESTAMP()+INTERVAL 7 HOUR)
            THEN 'OVERDUE' ELSE i.status END AS invoice_status
FROM contracts c JOIN rooms r ON r.id=c.room_id
LEFT JOIN invoices i ON i.contract_id=c.id AND i.billing_period=? AND i.status<>'CANCELLED'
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
                                row.getString("invoice_status")),
                billingPeriod,
                houseId,
                landlordId);
    }
}
