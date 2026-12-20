package com.troday.api.repository.jdbc;

import com.troday.api.dto.account.*;
import com.troday.api.entity.*;
import com.troday.api.repository.*;
import com.troday.api.repository.projection.*;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.*;

@Repository
public class AccountQueries {
    private final JdbcTemplate jdbc;
    private final WorkflowRepository support;

    public AccountQueries(JdbcTemplate jdbc, WorkflowRepository support) {
        this.jdbc = jdbc;
        this.support = support;
    }

    public List<Map<String, Object>> lockTenantIdentityVerificationsForAdminIdentityDecision(
            Long tenantIdentityVerificationsId) {
        return jdbc.queryForList(
                "SELECT id FROM tenant_identity_verifications WHERE id=? FOR UPDATE",
                tenantIdentityVerificationsId);
    }

    public int updateTenantIdentityVerificationsForAdminIdentityDecision(
            Object rejectionReason, Long tenantIdentityVerificationsId) {
        return jdbc.update(
                "UPDATE tenant_identity_verifications SET rejection_reason=? WHERE id=?",
                rejectionReason,
                tenantIdentityVerificationsId);
    }

    public List<Map<String, Object>> lockLandlordVerificationsForAdminLandlordDecision(
            Long landlordVerificationsId) {
        return jdbc.queryForList(
                "SELECT id FROM landlord_verifications WHERE id=? FOR UPDATE",
                landlordVerificationsId);
    }

    public int insertLandlordsForAdminLandlordDecision(Long landlordsId) {
        return jdbc.update("INSERT IGNORE INTO landlords(id) VALUES (?)", landlordsId);
    }

    public int updateLandlordVerificationsForAdminLandlordDecision(
            Object rejectionReason, Long landlordVerificationsId) {
        return jdbc.update(
                "UPDATE landlord_verifications SET rejection_reason=? WHERE id=?",
                rejectionReason,
                landlordVerificationsId);
    }

    public boolean existsVerificationTokensForCreateToken(Long userId, String purpose) {
        return support.exists(
                "SELECT id FROM verification_tokens WHERE user_id=? AND purpose=? AND"
                        + " created_at>UTC_TIMESTAMP(6)-INTERVAL 60 SECOND",
                userId,
                purpose);
    }

    public boolean existsVerificationTokensForConsume(Long verificationTokensId) {
        return support.exists(
                "SELECT id FROM verification_tokens WHERE id=? AND attempt_count>=max_attempts",
                verificationTokensId);
    }

    public int updateVerificationTokensForConsume(Long verificationTokensId) {
        return jdbc.update(
                "UPDATE verification_tokens SET consumed_at=UTC_TIMESTAMP(6) WHERE id=? AND"
                        + " consumed_at IS NULL",
                verificationTokensId);
    }

    public boolean existsLandlordsForUser(Long landlordsId) {
        return support.exists("SELECT id FROM landlords WHERE id=?", landlordsId);
    }
}
