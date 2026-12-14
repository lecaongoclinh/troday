package com.troday.api.entity;

import com.troday.api.validation.ValueRules;

import jakarta.persistence.*;

import java.time.*;

@Entity
@Table(name = "contract_change_requests")
public class ContractChangeRequest {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "contract_id", nullable = false)
    private Long contractId;

    @Column(name = "requested_by_id", nullable = false)
    private Long requestedById;

    @Column(name = "representative_room_tenant_id", nullable = false)
    private Long representativeRoomTenantId;

    @Column(name = "base_revision_id", nullable = false)
    private Long baseRevisionId;

    @Column(name = "proposed_revision_id")
    private Long proposedRevisionId;

    @Column(name = "target_room_id")
    private Long targetRoomId;

    @Column(name = "result_contract_id")
    private Long resultContractId;

    @Column(nullable = false)
    private String type;

    @Column(nullable = false)
    private String status = "PENDING";

    @Column(name = "requested_effective_date", nullable = false)
    private LocalDate requestedEffectiveDate;

    @Column(name = "proposal_snapshot", columnDefinition = "json", nullable = false)
    private String proposalSnapshot;

    private String message;

    @Column(name = "reviewed_by_id")
    private Long reviewedById;

    @Column(name = "rejection_reason")
    private String rejectionReason;

    @Column(name = "tenant_confirmed_by_id")
    private Long tenantConfirmedById;

    @Column(name = "applied_by_id")
    private Long appliedById;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    @Column(name = "tenant_confirmed_at")
    private LocalDateTime tenantConfirmedAt;

    @Column(name = "applied_at")
    private LocalDateTime appliedAt;

    @Column(name = "expires_at")
    private LocalDateTime expiresAt;

    @Column(name = "cancelled_at")
    private LocalDateTime cancelledAt;

    @Column(name = "cancelled_by_id")
    private Long cancelledById;

    @Column(name = "cancellation_reason")
    private String cancellationReason;

    public Long getId() {
        return id;
    }

    public Long getContractId() {
        return contractId;
    }

    public void setContractId(Long v) {
        contractId = v;
    }

    public Long getRequestedById() {
        return requestedById;
    }

    public void setRequestedById(Long v) {
        requestedById = v;
    }

    public Long getRepresentativeRoomTenantId() {
        return representativeRoomTenantId;
    }

    public void setRepresentativeRoomTenantId(Long v) {
        representativeRoomTenantId = v;
    }

    public Long getBaseRevisionId() {
        return baseRevisionId;
    }

    public void setBaseRevisionId(Long v) {
        baseRevisionId = v;
    }

    public Long getProposedRevisionId() {
        return proposedRevisionId;
    }

    public void setProposedRevisionId(Long v) {
        proposedRevisionId = v;
    }

    public Long getTargetRoomId() {
        return targetRoomId;
    }

    public void setTargetRoomId(Long v) {
        targetRoomId = v;
    }

    public Long getResultContractId() {
        return resultContractId;
    }

    public void setResultContractId(Long v) {
        resultContractId = v;
    }

    public String getType() {
        return type;
    }

    public void setType(String v) {
        type =
                ValueRules.oneOf(
                        v,
                        "ContractChangeRequest.type",
                        false,
                        "RENEWAL",
                        "TERMINATION",
                        "TRANSFER");
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String v) {
        status =
                ValueRules.oneOf(
                        v,
                        "ContractChangeRequest.status",
                        false,
                        "PENDING",
                        "APPROVED_WAITING_CONFIRMATION",
                        "READY_TO_APPLY",
                        "COMPLETED",
                        "REJECTED",
                        "CANCELLED",
                        "EXPIRED");
    }

    public LocalDate getRequestedEffectiveDate() {
        return requestedEffectiveDate;
    }

    public void setRequestedEffectiveDate(LocalDate v) {
        requestedEffectiveDate = v;
    }

    public String getProposalSnapshot() {
        return proposalSnapshot;
    }

    public void setProposalSnapshot(String v) {
        proposalSnapshot = v;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String v) {
        message = v;
    }

    public Long getReviewedById() {
        return reviewedById;
    }

    public void setReviewedById(Long v) {
        reviewedById = v;
    }

    public String getRejectionReason() {
        return rejectionReason;
    }

    public void setRejectionReason(String v) {
        rejectionReason = v;
    }

    public Long getTenantConfirmedById() {
        return tenantConfirmedById;
    }

    public void setTenantConfirmedById(Long v) {
        tenantConfirmedById = v;
    }

    public Long getAppliedById() {
        return appliedById;
    }

    public void setAppliedById(Long v) {
        appliedById = v;
    }

    public LocalDateTime getReviewedAt() {
        return reviewedAt;
    }

    public void setReviewedAt(LocalDateTime v) {
        reviewedAt = v;
    }

    public LocalDateTime getTenantConfirmedAt() {
        return tenantConfirmedAt;
    }

    public void setTenantConfirmedAt(LocalDateTime v) {
        tenantConfirmedAt = v;
    }

    public LocalDateTime getAppliedAt() {
        return appliedAt;
    }

    public void setAppliedAt(LocalDateTime v) {
        appliedAt = v;
    }

    public LocalDateTime getExpiresAt() {
        return expiresAt;
    }

    public void setExpiresAt(LocalDateTime v) {
        expiresAt = v;
    }

    public LocalDateTime getCancelledAt() {
        return cancelledAt;
    }

    public void setCancelledAt(LocalDateTime v) {
        cancelledAt = v;
    }

    public Long getCancelledById() {
        return cancelledById;
    }

    public void setCancelledById(Long v) {
        cancelledById = v;
    }

    public String getCancellationReason() {
        return cancellationReason;
    }

    public void setCancellationReason(String v) {
        cancellationReason = v;
    }
}
