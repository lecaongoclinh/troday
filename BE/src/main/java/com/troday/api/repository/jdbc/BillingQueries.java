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

    public List<InvoiceService> findRoomServicesForPreview(
            Long contractId, LocalDate billingPeriod, Long roomId, LocalDate period) {
        return jdbc.query(
                """
SELECT rs.id, hs.name, hs.unit,
       COALESCE(rs.calculation_method_override, hs.default_calculation_method) AS calculation_method,
       COALESCE(rs.unit_price_override, hs.default_unit_price) AS unit_price,
       previous_item.id AS previous_item_id, previous_item.current_reading
FROM room_services rs
JOIN house_services hs ON hs.id=rs.house_service_id
LEFT JOIN invoices previous_invoice
  ON previous_invoice.contract_id=? AND previous_invoice.room_id=rs.room_id
  AND previous_invoice.billing_period=? AND previous_invoice.status IN ('UNPAID','OVERDUE','PAID')
LEFT JOIN invoice_items previous_item
  ON previous_item.invoice_id=previous_invoice.id AND previous_item.room_service_id=rs.id
  AND previous_item.calculation_method_snapshot='METERED'
  AND COALESCE(rs.calculation_method_override, hs.default_calculation_method)='METERED'
WHERE rs.room_id=? AND rs.is_active=TRUE AND hs.is_active=TRUE
ORDER BY rs.id
""",
                (row, ignored) -> {
                    BigDecimal previous = row.getBigDecimal("current_reading");
                    return new InvoiceService(
                            row.getLong("id"),
                            row.getString("name"),
                            row.getString("unit"),
                            row.getString("calculation_method"),
                            row.getBigDecimal("unit_price"),
                            previous,
                            previous == null ? null : period.minusMonths(1),
                            row.getObject("previous_item_id", Long.class));
                },
                contractId,
                billingPeriod,
                roomId);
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
  AND EXISTS (
    SELECT 1 FROM room_services rs JOIN house_services hs ON hs.id=rs.house_service_id
    WHERE rs.room_id=r.id AND rs.is_active=TRUE AND hs.is_active=TRUE
      AND COALESCE(rs.calculation_method_override, hs.default_calculation_method)='METERED'
  )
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

    public BigDecimal findContractRevisionsForRevisionRent(Long contractRevisionsId) {
        return jdbc.queryForObject(
                "SELECT rent_amount FROM contract_revisions WHERE id=?",
                BigDecimal.class,
                contractRevisionsId);
    }
}
