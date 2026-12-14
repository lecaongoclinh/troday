package com.troday.api.entity;

import com.troday.api.validation.ValueRules;

import jakarta.persistence.*;

import java.time.LocalDateTime;
import java.time.ZoneOffset;

@Entity
@Table(name = "landlord_verifications")
public class LandlordVerification {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "applicant_user_id", nullable = false)
    private Long applicantUserId;

    @Column(name = "identity_number", nullable = false)
    private String identityNumber;

    @Column(name = "identity_file_id", nullable = false)
    private Long identityFileId;

    private String status = "PENDING";

    @Column(name = "reviewed_by_id")
    private Long reviewedById;

    @Column(name = "rejection_reason")
    private String rejectionReason;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    public Long getId() {
        return id;
    }

    public Long getApplicantUserId() {
        return applicantUserId;
    }

    public void setApplicantUserId(Long value) {
        applicantUserId = value;
    }

    public String getIdentityNumber() {
        return identityNumber;
    }

    public void setIdentityNumber(String value) {
        identityNumber = value;
    }

    public Long getIdentityFileId() {
        return identityFileId;
    }

    public void setIdentityFileId(Long value) {
        identityFileId = value;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String value) {
        status =
                ValueRules.oneOf(
                        value,
                        "LandlordVerification.status",
                        false,
                        "PENDING",
                        "APPROVED",
                        "REJECTED",
                        "WITHDRAWN");
    }

    public void setReviewedById(Long value) {
        reviewedById = value;
    }

    public void setReviewedAt(LocalDateTime value) {
        reviewedAt = value;
    }

    public void setRejectionReason(String value) {
        rejectionReason = value;
    }

    public String getRejectionReason() {
        return rejectionReason;
    }

    public Long getReviewedById() {
        return reviewedById;
    }

    public LocalDateTime getReviewedAt() {
        return reviewedAt;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    @PrePersist
    void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now(ZoneOffset.UTC);
    }
}
