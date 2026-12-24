package com.troday.api.entity;

import com.troday.api.validation.ValueRules;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "roommate_profiles")
public class RoommateProfile {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "tenant_id", nullable = false, unique = true)
    private Long tenantId;

    @Column(name = "housing_status", nullable = false)
    private String housingStatus;

    @Column(name = "current_room_tenant_id")
    private Long currentRoomTenantId;

    @Column(name = "external_context")
    private String externalContext;

    @Column(name = "available_from", nullable = false)
    private LocalDate availableFrom;

    @Column(name = "budget_min")
    private BigDecimal budgetMin;

    @Column(name = "budget_max")
    private BigDecimal budgetMax;

    @Column(name = "preferred_location")
    private String preferredLocation;

    @Column(name = "preferred_area_code", length = 5)
    private String preferredAreaCode;

    @Column(name = "preferred_gender")
    private String preferredGender;

    @Column(name = "profile_version", nullable = false)
    private Long profileVersion = 1L;

    @Column(nullable = false)
    private boolean active;

    // Moving in or out does not rewrite the saved profile. Keep the managed entity unchanged.
    public RoommateProfile withCurrentStay(Long activeStayId) {
        boolean inSystem = "IN_SYSTEM".equals(housingStatus);
        if (activeStayId == null ? !inSystem : inSystem && activeStayId.equals(currentRoomTenantId))
            return this;
        var copy = new RoommateProfile();
        copy.id = id;
        copy.tenantId = tenantId;
        copy.housingStatus = activeStayId == null ? "NO_ACCOMMODATION" : "IN_SYSTEM";
        copy.currentRoomTenantId = activeStayId;
        copy.availableFrom = availableFrom;
        copy.budgetMin = budgetMin;
        copy.budgetMax = budgetMax;
        copy.preferredLocation = preferredLocation;
        copy.preferredAreaCode = preferredAreaCode;
        copy.preferredGender = preferredGender;
        copy.profileVersion = profileVersion;
        copy.active = active;
        return copy;
    }

    public Long getId() {
        return id;
    }

    public Long getTenantId() {
        return tenantId;
    }

    public void setTenantId(Long v) {
        tenantId = v;
    }

    public String getHousingStatus() {
        return housingStatus;
    }

    public void setHousingStatus(String v) {
        housingStatus =
                ValueRules.oneOf(
                        v,
                        "RoommateProfile.housing_status",
                        false,
                        "NO_ACCOMMODATION",
                        "IN_SYSTEM",
                        "EXTERNAL");
    }

    public Long getCurrentRoomTenantId() {
        return currentRoomTenantId;
    }

    public void setCurrentRoomTenantId(Long v) {
        currentRoomTenantId = v;
    }

    public String getExternalContext() {
        return externalContext;
    }

    public void setExternalContext(String v) {
        externalContext = v;
    }

    public LocalDate getAvailableFrom() {
        return availableFrom;
    }

    public void setAvailableFrom(LocalDate v) {
        availableFrom = v;
    }

    public BigDecimal getBudgetMin() {
        return budgetMin;
    }

    public void setBudgetMin(BigDecimal v) {
        budgetMin = v;
    }

    public BigDecimal getBudgetMax() {
        return budgetMax;
    }

    public void setBudgetMax(BigDecimal v) {
        budgetMax = v;
    }

    public String getPreferredLocation() {
        return preferredLocation;
    }

    public void setPreferredLocation(String v) {
        preferredLocation = v;
    }

    public String getPreferredAreaCode() {
        return preferredAreaCode;
    }

    public void setPreferredAreaCode(String v) {
        preferredAreaCode = v;
    }

    public String getPreferredGender() {
        return preferredGender;
    }

    public void setPreferredGender(String v) {
        preferredGender = v;
    }

    public Long getProfileVersion() {
        return profileVersion;
    }

    public void setProfileVersion(Long v) {
        profileVersion = v;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean v) {
        active = v;
    }
}
