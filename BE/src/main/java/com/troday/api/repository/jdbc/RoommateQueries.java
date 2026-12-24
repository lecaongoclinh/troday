package com.troday.api.repository.jdbc;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.troday.api.entity.*;
import com.troday.api.repository.*;
import com.troday.api.repository.projection.*;
import com.troday.api.repository.projection.RoommateFeaturesData.Preference;
import com.troday.api.repository.projection.RoommateServiceData.*;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.*;

@Repository
public class RoommateQueries {
    private final ObjectMapper mapper;
    private final JdbcTemplate jdbc;
    private final WorkflowRepository support;

    public RoommateQueries(JdbcTemplate jdbc, WorkflowRepository support, ObjectMapper mapper) {
        this.jdbc = jdbc;
        this.support = support;
        this.mapper = mapper;
    }

    public boolean existsRoommateRequestsForPublicProfile(
            Long senderId, Long receiverId, Long senderIdArgument, Long receiverIdArgument) {
        return support.exists(
                "SELECT id FROM roommate_requests WHERE (sender_id=? AND receiver_id=?) OR"
                        + " (sender_id=? AND receiver_id=?)",
                senderId,
                receiverId,
                senderIdArgument,
                receiverIdArgument);
    }

    public List<Map<String, Object>> lockUsersForLockProfileOwners(Long argument1, Long argument2) {
        return jdbc.queryForList(
                "SELECT id FROM users WHERE id IN (?,?) ORDER BY id FOR UPDATE",
                argument1,
                argument2);
    }

    public Long findRoommateProfilesForFeedback(Long profileId) {
        return jdbc
                .queryForList(
                        "SELECT tenant_id FROM roommate_profiles WHERE id=?", Long.class, profileId)
                .stream()
                .findFirst()
                .orElse(null);
    }

    public int insertRoommatePairFeedbackForFeedback(
            Long argument1,
            Long argument2,
            Long argument3,
            Long argument4,
            String argument5,
            String argument6,
            String argument7,
            int argument8,
            Boolean argument9,
            Boolean argument10) {
        return jdbc.update(
                """
INSERT INTO roommate_pair_feedback (low_profile_id,high_profile_id,low_profile_version,high_profile_version,
    feature_version,feature_hash,features,preview_score,low_suitable,high_suitable)
VALUES (?,?,?,?,?,?,?,?,?,?)
ON DUPLICATE KEY UPDATE low_suitable=COALESCE(VALUES(low_suitable),low_suitable),
    high_suitable=COALESCE(VALUES(high_suitable),high_suitable),updated_at=UTC_TIMESTAMP(6)
""",
                argument1,
                argument2,
                argument3,
                argument4,
                argument5,
                argument6,
                argument7,
                argument8,
                argument9,
                argument10);
    }

    public Optional<Long> findContractsForRepresentativeContract(RoommateProfile profile) {
        return jdbc
                .queryForList(
                        """
SELECT c.id FROM contracts c JOIN room_tenants rt
    ON c.representative_room_tenant_id=rt.id AND rt.contract_id=c.id
WHERE rt.id=? AND rt.tenant_id=? AND rt.status='ACTIVE' AND c.status='ACTIVE'
""",
                        Long.class,
                        profile.getCurrentRoomTenantId(),
                        profile.getTenantId())
                .stream()
                .findFirst();
    }

    public Map<String, Boolean> findRoommatePairFeedbackForReviewsBy(
            Long lowProfileId,
            Long lowProfileVersion,
            String featureVersion,
            Long highProfileId,
            Long highProfileVersion,
            String featureVersionArgument) {
        return jdbc.query(
                """
SELECT feature_hash, low_suitable AS suitable FROM roommate_pair_feedback
WHERE low_profile_id=? AND low_profile_version=? AND low_suitable IS NOT NULL AND feature_version=?
UNION ALL
SELECT feature_hash, high_suitable AS suitable FROM roommate_pair_feedback
WHERE high_profile_id=? AND high_profile_version=? AND high_suitable IS NOT NULL AND feature_version=?
""",
                rs -> {
                    Map<String, Boolean> reviews = new HashMap<>();
                    while (rs.next()) reviews.put(rs.getString(1), rs.getBoolean(2));
                    return reviews;
                },
                lowProfileId,
                lowProfileVersion,
                featureVersion,
                highProfileId,
                highProfileVersion,
                featureVersionArgument);
    }

    public Map<Long, ActiveProfile> findRoommateProfilesForActiveProfiles() {
        return jdbc.query(
                """
SELECT p.id,p.profile_version,u.full_name,person.gender,
       (SELECT MIN(rt.id) FROM room_tenants rt WHERE rt.tenant_id=p.tenant_id AND rt.status='ACTIVE') AS active_stay_id
FROM roommate_profiles p JOIN users u ON u.id=p.tenant_id
LEFT JOIN personal_profiles person ON person.user_id=u.id
WHERE p.active=TRUE AND u.status='ACTIVE'
""",
                rs -> {
                    Map<Long, ActiveProfile> values = new HashMap<>();
                    while (rs.next())
                        values.put(
                                rs.getLong(1),
                                new ActiveProfile(
                                        rs.getLong(2), rs.getString(3), rs.getString(4),
                                        rs.getObject("active_stay_id", Long.class)));
                    return values;
                });
    }

    public Map<Long, Map<Long, Preference>> findProfileLifestylesForPreferences() {
        return jdbc.query(
                """
SELECT l.*,c.value_type,c.code,c.name FROM profile_lifestyles l JOIN lifestyle_criteria c ON c.id=l.criterion_id
JOIN roommate_profiles p ON p.id=l.profile_id WHERE c.active=TRUE AND p.active=TRUE
ORDER BY l.profile_id,l.criterion_id
""",
                rs -> {
                    Map<Long, Map<Long, Preference>> values = new HashMap<>();
                    while (rs.next()) {
                        var pref =
                                new Preference(
                                        rs.getString("code"),
                                        rs.getString("name"),
                                        rs.getString("value_type"),
                                        parsePreference(rs.getString("self_value")),
                                        parsePreference(rs.getString("preferred_value")),
                                        rs.getBoolean("is_mandatory"),
                                        rs.getInt("importance"));
                        values.computeIfAbsent(
                                        rs.getLong("profile_id"), ignored -> new LinkedHashMap<>())
                                .put(rs.getLong("criterion_id"), pref);
                    }
                    return values;
                });
    }

    public boolean existsProfileLifestylesForAdminUpdateCriterion(Long criterionId) {
        return support.exists(
                "SELECT id FROM profile_lifestyles WHERE criterion_id=?", criterionId);
    }

    public List<Map<String, Object>> lockRoommateRequestsForRespond(Long roommateRequestsId) {
        return jdbc.queryForList(
                "SELECT id FROM roommate_requests WHERE id=? FOR UPDATE", roommateRequestsId);
    }

    public List<Map<String, Object>> lockRoommateRequestsForEnd(Long roommateRequestsId) {
        return jdbc.queryForList(
                "SELECT id FROM roommate_requests WHERE id=? FOR UPDATE", roommateRequestsId);
    }

    public List<Long> findRoomTenantsForApplyProfile(Long tenantId) {
        return jdbc.queryForList(
                "SELECT id FROM room_tenants WHERE tenant_id=? AND status='ACTIVE' ORDER BY id LIMIT 1",
                Long.class,
                tenantId);
    }

    public Long findRoomTenantsForPublicProfile(RoommateProfile p) {
        return jdbc
                .queryForList(
                        "SELECT contract_id FROM room_tenants WHERE id=? AND tenant_id=? AND"
                                + " status='ACTIVE'",
                        Long.class,
                        p.getCurrentRoomTenantId(),
                        p.getTenantId())
                .stream()
                .findFirst()
                .orElse(null);
    }

    private JsonNode parsePreference(String value) {
        if (value == null) return null;
        try {
            return mapper.readTree(value);
        } catch (JsonProcessingException e) {
            return null;
        }
    }
}
