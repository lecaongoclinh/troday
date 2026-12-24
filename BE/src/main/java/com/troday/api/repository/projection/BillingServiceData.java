package com.troday.api.repository.projection;

import com.troday.api.entity.*;
import com.troday.api.repository.*;

import java.math.*;
import java.time.*;
import java.util.*;

public final class BillingServiceData {
    private BillingServiceData() {}

    public record InvoiceSummary(
            long invoiceCount,
            long paidCount,
            long outstandingCount,
            long overdueCount,
            BigDecimal paidTotal,
            BigDecimal outstandingTotal) {}

    public record InvoicePayer(Long id, String name) {}

    public record InvoiceService(
            Long roomServiceId,
            String name,
            String unit,
            String calculationMethod,
            BigDecimal unitPrice,
            BigDecimal previousReading,
            LocalDate previousBillingPeriod,
            Long previousItemId) {}

    public record InvoicePreview(
            Long contractId,
            Long roomId,
            Long revisionId,
            LocalDate billingPeriod,
            BigDecimal rentAmount,
            Long defaultPayerId,
            List<InvoicePayer> payers,
            List<InvoiceService> services) {}

    public record BillableRoom(
            Long contractId,
            Long roomId,
            String roomCode,
            String contractNumber,
            Long invoiceId,
            String invoiceStatus,
            BigDecimal invoiceTotal) {}
}
