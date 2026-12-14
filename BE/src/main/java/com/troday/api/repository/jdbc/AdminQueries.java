package com.troday.api.repository.jdbc;

import com.troday.api.dto.OperationContext;
import com.troday.api.dto.PageResult;
import com.troday.api.entity.*;
import com.troday.api.repository.*;
import com.troday.api.repository.projection.*;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.*;

@Repository
public class AdminQueries {
    private final JdbcTemplate jdbc;
    private final WorkflowRepository support;

    public AdminQueries(JdbcTemplate jdbc, WorkflowRepository support) {
        this.jdbc = jdbc;
        this.support = support;
    }

    public boolean existsRoommateRequestsForCreateReport(
            Long roommateRequestsId, Long senderId, Long receiverId) {
        return support.exists(
                "SELECT id FROM roommate_requests WHERE id=? AND (sender_id=? OR receiver_id=?)",
                roommateRequestsId,
                senderId,
                receiverId);
    }

    public int updateFilesForCreateReport(Long reportId, long filesId) {
        return jdbc.update(
                "UPDATE files SET report_id=? WHERE id=? AND report_id IS NULL", reportId, filesId);
    }

    public PageResult<Long> findReportsPageForMyReports(
            List<Object> reporterId, OperationContext r) {
        return support.page(
                r,
                "FROM reports p WHERE p.reporter_id=?",
                "p.id",
                "p.reason",
                "p.id DESC",
                reporterId,
                Map.of("status", "p.status", "type", "p.type"));
    }

    public PageResult<Long> findReportsPageForAdminReports(
            List<Object> argument1, OperationContext r) {
        return support.page(
                r,
                "FROM reports p WHERE 1=1",
                "p.id",
                "p.reason",
                "p.id DESC",
                argument1,
                Map.of("status", "p.status", "type", "p.type"));
    }

    public PageResult<Long> findUsersPageForUsers(List<Object> argument1, OperationContext r) {
        return support.page(
                r,
                "FROM users u WHERE 1=1",
                "u.id",
                "CONCAT_WS(' ',u.full_name,u.email,u.phone_number)",
                "u.id DESC",
                argument1,
                Map.of("status", "u.status", "role", "u.role"));
    }

    public int updateAuthSessionsForLock(Long userId) {
        return jdbc.update(
                "UPDATE auth_sessions SET"
                        + " revoked_at=UTC_TIMESTAMP(6),revocation_reason='ACCOUNT_LOCKED' WHERE"
                        + " user_id=? AND revoked_at IS NULL",
                userId);
    }

    public boolean existsAdminsForTemplateList(Long adminsId) {
        return support.exists("SELECT id FROM admins WHERE id=?", adminsId);
    }

    public PageResult<Long> findModerationActionsPageForActionList(
            List<Object> argument1, OperationContext r) {
        return support.page(
                r,
                "FROM moderation_actions a WHERE 1=1",
                "a.id",
                "CONCAT_WS(' ',a.action,a.reason)",
                "a.occurred_at DESC,a.id DESC",
                argument1,
                Map.of(
                        "action",
                        "a.action",
                        "actorUserId",
                        "a.actor_user_id",
                        "targetUserId",
                        "a.target_user_id",
                        "targetPostId",
                        "a.target_post_id"));
    }

    public Long countPostsForDashboard() {
        return jdbc.queryForObject(
                "SELECT COUNT(*) FROM posts WHERE status='PENDING_REVIEW'", Long.class);
    }

    public Long countTenantIdentityVerificationsForDashboard() {
        return jdbc.queryForObject(
                "SELECT COUNT(*) FROM tenant_identity_verifications WHERE status='PENDING'",
                Long.class);
    }

    public Long countLandlordVerificationsForDashboard() {
        return jdbc.queryForObject(
                "SELECT COUNT(*) FROM landlord_verifications WHERE status='PENDING'", Long.class);
    }

    public Long countRentalHouseVerificationsForDashboard() {
        return jdbc.queryForObject(
                "SELECT COUNT(*) FROM rental_house_verifications WHERE status='PENDING'",
                Long.class);
    }

    public LocalDateTime findReportsForReport(Long reportsId) {
        return jdbc.queryForObject(
                "SELECT created_at FROM reports WHERE id=?", LocalDateTime.class, reportsId);
    }

    public List<Long> findFilesForReport(Long reportId) {
        return jdbc.queryForList("SELECT id FROM files WHERE report_id=?", Long.class, reportId);
    }
}
