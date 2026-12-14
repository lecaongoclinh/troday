package com.troday.api.entity;

import com.troday.api.validation.ValueRules;

import jakarta.persistence.*;

import java.time.*;

@Entity
@Table(name = "occupant_join_requests")
public class OccupantJoinRequest {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "contract_id", nullable = false)
    private Long contractId;

    @Column(name = "applicant_id", nullable = false)
    private Long applicantId;

    @Column(name = "requested_by_id", nullable = false)
    private Long requestedById;

    @Column(name = "representative_room_tenant_id", nullable = false)
    private Long representativeRoomTenantId;

    @Column(name = "planned_move_in_date", nullable = false)
    private LocalDate plannedMoveInDate;

    @Column(nullable = false)
    private String status = "PENDING_CONSENT";

    @Column(name = "representative_consented_by_id")
    private Long representativeConsentedById;

    @Column(name = "representative_consented_at")
    private LocalDateTime representativeConsentedAt;

    @Column(name = "applicant_consented_by_id")
    private Long applicantConsentedById;

    @Column(name = "applicant_consented_at")
    private LocalDateTime applicantConsentedAt;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    @Column(name = "hold_expires_at")
    private LocalDateTime holdExpiresAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @Column(name = "cancelled_at")
    private LocalDateTime cancelledAt;

    @Column(name = "cancelled_by_id")
    private Long cancelledById;

    @Column(name = "cancellation_reason")
    private String cancellationReason;

    @Column(name = "reviewed_by_id")
    private Long reviewedById;

    @Column(name = "rejection_reason")
    private String rejectionReason;

    @Column(name = "completed_room_tenant_id")
    private Long completedRoomTenantId;

    private String message;

    public Long getId() {
        return id;
    }

    public Long getContractId() {
        return contractId;
    }

    public void setContractId(Long v) {
        contractId = v;
    }

    public Long getApplicantId() {
        return applicantId;
    }

    public void setApplicantId(Long v) {
        applicantId = v;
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

    public LocalDate getPlannedMoveInDate() {
        return plannedMoveInDate;
    }

    public void setPlannedMoveInDate(LocalDate v) {
        plannedMoveInDate = v;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String v) {
        status =
                ValueRules.oneOf(
                        v,
                        "OccupantJoinRequest.status",
                        false,
                        "PENDING_CONSENT",
                        "PENDING_LANDLORD",
                        "APPROVED",
                        "COMPLETED",
                        "REJECTED",
                        "CANCELLED",
                        "EXPIRED");
    }

    public Long getRepresentativeConsentedById() {
        return representativeConsentedById;
    }

    public void setRepresentativeConsentedById(Long v) {
        representativeConsentedById = v;
    }

    public LocalDateTime getRepresentativeConsentedAt() {
        return representativeConsentedAt;
    }

    public void setRepresentativeConsentedAt(LocalDateTime v) {
        representativeConsentedAt = v;
    }

    public Long getApplicantConsentedById() {
        return applicantConsentedById;
    }

    public void setApplicantConsentedById(Long v) {
        applicantConsentedById = v;
    }

    public LocalDateTime getApplicantConsentedAt() {
        return applicantConsentedAt;
    }

    public void setApplicantConsentedAt(LocalDateTime v) {
        applicantConsentedAt = v;
    }

    public LocalDateTime getReviewedAt() {
        return reviewedAt;
    }

    public void setReviewedAt(LocalDateTime v) {
        reviewedAt = v;
    }

    public LocalDateTime getHoldExpiresAt() {
        return holdExpiresAt;
    }

    public void setHoldExpiresAt(LocalDateTime v) {
        holdExpiresAt = v;
    }

    public LocalDateTime getCompletedAt() {
        return completedAt;
    }

    public void setCompletedAt(LocalDateTime v) {
        completedAt = v;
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

    public Long getCompletedRoomTenantId() {
        return completedRoomTenantId;
    }

    public void setCompletedRoomTenantId(Long v) {
        completedRoomTenantId = v;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String v) {
        message = v;
    }
}
