package com.troday.api.entity;

import com.troday.api.validation.ValueRules;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "room_viewing_requests")
public class Viewing {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "room_id", nullable = false)
    private Long roomId;

    @Column(name = "house_id", nullable = false)
    private Long houseId;

    @Column(name = "conversation_id", nullable = false)
    private Long conversationId;

    @Column(name = "tenant_id", nullable = false)
    private Long tenantId;

    @Column(name = "created_by_id", nullable = false)
    private Long createdById;

    @Column(name = "starts_at", nullable = false)
    private LocalDateTime startsAt;

    @Column(name = "ends_at", nullable = false)
    private LocalDateTime endsAt;

    private String notes;

    @Column(nullable = false)
    private String status = "SCHEDULED";

    @Column(name = "attendance_confirmed_by_id")
    private Long attendanceConfirmedById;

    @Column(name = "attendance_confirmed_at")
    private LocalDateTime attendanceConfirmedAt;

    @Column(name = "cancelled_at")
    private LocalDateTime cancelledAt;

    @Column(name = "cancelled_by_id")
    private Long cancelledById;

    @Column(name = "cancellation_reason")
    private String cancellationReason;

    @Column(name = "rental_decision", nullable = false)
    private String rentalDecision = "WAITING";

    @Column(name = "rental_decided_by_id")
    private Long rentalDecidedById;

    @Column(name = "rental_decided_at")
    private LocalDateTime rentalDecidedAt;

    @Column(name = "rental_withdrawn_at")
    private LocalDateTime rentalWithdrawnAt;

    public Long getId() {
        return id;
    }

    public Long getRoomId() {
        return roomId;
    }

    public void setRoomId(Long v) {
        roomId = v;
    }

    public Long getHouseId() {
        return houseId;
    }

    public void setHouseId(Long v) {
        houseId = v;
    }

    public Long getConversationId() {
        return conversationId;
    }

    public void setConversationId(Long v) {
        conversationId = v;
    }

    public Long getTenantId() {
        return tenantId;
    }

    public void setTenantId(Long v) {
        tenantId = v;
    }

    public Long getCreatedById() {
        return createdById;
    }

    public void setCreatedById(Long v) {
        createdById = v;
    }

    public LocalDateTime getStartsAt() {
        return startsAt;
    }

    public void setStartsAt(LocalDateTime v) {
        startsAt = v;
    }

    public LocalDateTime getEndsAt() {
        return endsAt;
    }

    public void setEndsAt(LocalDateTime v) {
        endsAt = v;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String v) {
        notes = v;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String v) {
        status =
                ValueRules.oneOf(
                        v,
                        "Viewing.status",
                        false,
                        "SCHEDULED",
                        "COMPLETED",
                        "CANCELLED",
                        "NO_SHOW");
    }

    public Long getAttendanceConfirmedById() {
        return attendanceConfirmedById;
    }

    public void setAttendanceConfirmedById(Long v) {
        attendanceConfirmedById = v;
    }

    public LocalDateTime getAttendanceConfirmedAt() {
        return attendanceConfirmedAt;
    }

    public void setAttendanceConfirmedAt(LocalDateTime v) {
        attendanceConfirmedAt = v;
    }

    public Long getCancelledById() {
        return cancelledById;
    }

    public void setCancelledById(Long v) {
        cancelledById = v;
    }

    public LocalDateTime getCancelledAt() {
        return cancelledAt;
    }

    public void setCancelledAt(LocalDateTime v) {
        cancelledAt = v;
    }

    public String getCancellationReason() {
        return cancellationReason;
    }

    public void setCancellationReason(String v) {
        cancellationReason = v;
    }

    public String getRentalDecision() {
        return rentalDecision;
    }

    public void setRentalDecision(String v) {
        rentalDecision =
                ValueRules.oneOf(
                        v,
                        "Viewing.rental_decision",
                        false,
                        "WAITING",
                        "AGREED",
                        "DECLINED",
                        "WITHDRAWN");
    }

    public Long getRentalDecidedById() {
        return rentalDecidedById;
    }

    public void setRentalDecidedById(Long v) {
        rentalDecidedById = v;
    }

    public LocalDateTime getRentalDecidedAt() {
        return rentalDecidedAt;
    }

    public void setRentalDecidedAt(LocalDateTime v) {
        rentalDecidedAt = v;
    }

    public LocalDateTime getRentalWithdrawnAt() {
        return rentalWithdrawnAt;
    }

    public void setRentalWithdrawnAt(LocalDateTime v) {
        rentalWithdrawnAt = v;
    }
}
