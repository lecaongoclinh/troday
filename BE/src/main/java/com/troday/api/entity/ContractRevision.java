package com.troday.api.entity;

import com.troday.api.validation.ValueRules;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "contract_revisions",
        uniqueConstraints = @UniqueConstraint(columnNames = {"contract_id", "revision_number"}))
public class ContractRevision {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "contract_id", nullable = false)
    private Long contractId;

    @Column(name = "revision_number", nullable = false)
    private Integer revisionNumber;

    @Column(name = "created_by_id", nullable = false)
    private Long createdById;

    @Column(nullable = false)
    private String kind = "INITIAL";

    @Column(nullable = false)
    private String status = "DRAFT";

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date", nullable = false)
    private LocalDate endDate;

    @Column(name = "effective_from", nullable = false)
    private LocalDate effectiveFrom;

    @Column(name = "rent_amount", nullable = false)
    private BigDecimal rentAmount;

    @Column(name = "deposit_amount", nullable = false)
    private BigDecimal depositAmount;

    @Lob
    @Column(nullable = false)
    private String content;

    @Column(name = "members_snapshot", columnDefinition = "json", nullable = false)
    private String membersSnapshot = "[]";

    @Column(name = "service_terms_snapshot", columnDefinition = "json")
    private String serviceTermsSnapshot;

    @Column(name = "representative_room_tenant_id", nullable = false)
    private Long representativeRoomTenantId;

    @Column(name = "landlord_confirmed_by_id")
    private Long landlordConfirmedById;

    @Column(name = "tenant_confirmed_by_id")
    private Long tenantConfirmedById;

    @Column(name = "landlord_confirmed_at")
    private LocalDateTime landlordConfirmedAt;

    @Column(name = "tenant_confirmed_at")
    private LocalDateTime tenantConfirmedAt;

    @Column(name = "sent_at")
    private LocalDateTime sentAt;

    @Column(name = "applied_at")
    private LocalDateTime appliedAt;

    @Column(name = "tenant_feedback")
    private String tenantFeedback;

    @Column(name = "template_id")
    private Long templateId;

    public Long getTemplateId() {
        return templateId;
    }

    public void setTemplateId(Long value) {
        templateId = value;
    }

    @Column(name = "document_file_id")
    private Long documentFileId;

    public Long getDocumentFileId() {
        return documentFileId;
    }

    public void setDocumentFileId(Long value) {
        documentFileId = value;
    }

    public Long getId() {
        return id;
    }

    public Long getContractId() {
        return contractId;
    }

    public void setContractId(Long v) {
        contractId = v;
    }

    public Integer getRevisionNumber() {
        return revisionNumber;
    }

    public void setRevisionNumber(Integer v) {
        revisionNumber = ValueRules.positive(v, "ContractRevision.revision_number");
    }

    public Long getCreatedById() {
        return createdById;
    }

    public void setCreatedById(Long v) {
        createdById = v;
    }

    public String getKind() {
        return kind;
    }

    public void setKind(String v) {
        kind =
                ValueRules.oneOf(
                        v,
                        "ContractRevision.kind",
                        false,
                        "INITIAL",
                        "RENEWAL",
                        "TERMINATION",
                        "TRANSFER",
                        "REPLACEMENT",
                        "PAPER_IMPORT");
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String v) {
        status =
                ValueRules.oneOf(
                        v,
                        "ContractRevision.status",
                        false,
                        "DRAFT",
                        "PENDING_CONFIRMATION",
                        "CONFIRMED",
                        "IMPORTED",
                        "SUPERSEDED",
                        "CANCELLED");
    }

    public LocalDate getStartDate() {
        return startDate;
    }

    public void setStartDate(LocalDate v) {
        startDate = v;
    }

    public LocalDate getEndDate() {
        return endDate;
    }

    public void setEndDate(LocalDate v) {
        endDate = v;
    }

    public LocalDate getEffectiveFrom() {
        return effectiveFrom;
    }

    public void setEffectiveFrom(LocalDate v) {
        effectiveFrom = v;
    }

    public BigDecimal getRentAmount() {
        return rentAmount;
    }

    public void setRentAmount(BigDecimal v) {
        rentAmount = ValueRules.nonNegative(v, "ContractRevision.rent_amount");
    }

    public BigDecimal getDepositAmount() {
        return depositAmount;
    }

    public void setDepositAmount(BigDecimal v) {
        depositAmount = ValueRules.nonNegative(v, "ContractRevision.deposit_amount");
    }

    public String getContent() {
        return content;
    }

    public void setContent(String v) {
        content = v;
    }

    public String getServiceTermsSnapshot() {
        return serviceTermsSnapshot;
    }

    public void setServiceTermsSnapshot(String value) {
        serviceTermsSnapshot = value;
    }

    public String getMembersSnapshot() {
        return membersSnapshot;
    }

    public void setMembersSnapshot(String v) {
        membersSnapshot = v;
    }

    public Long getRepresentativeRoomTenantId() {
        return representativeRoomTenantId;
    }

    public void setRepresentativeRoomTenantId(Long v) {
        representativeRoomTenantId = v;
    }

    public Long getLandlordConfirmedById() {
        return landlordConfirmedById;
    }

    public void setLandlordConfirmedById(Long v) {
        landlordConfirmedById = v;
    }

    public Long getTenantConfirmedById() {
        return tenantConfirmedById;
    }

    public void setTenantConfirmedById(Long v) {
        tenantConfirmedById = v;
    }

    public LocalDateTime getLandlordConfirmedAt() {
        return landlordConfirmedAt;
    }

    public void setLandlordConfirmedAt(LocalDateTime v) {
        landlordConfirmedAt = v;
    }

    public LocalDateTime getTenantConfirmedAt() {
        return tenantConfirmedAt;
    }

    public void setTenantConfirmedAt(LocalDateTime v) {
        tenantConfirmedAt = v;
    }

    public LocalDateTime getSentAt() {
        return sentAt;
    }

    public void setSentAt(LocalDateTime v) {
        sentAt = v;
    }

    public LocalDateTime getAppliedAt() {
        return appliedAt;
    }

    public void setAppliedAt(LocalDateTime v) {
        appliedAt = v;
    }

    public String getTenantFeedback() {
        return tenantFeedback;
    }

    public void setTenantFeedback(String v) {
        tenantFeedback = v;
    }
}
