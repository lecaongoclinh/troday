package com.troday.api.repository.jdbc;

import com.troday.api.dto.*;
import com.troday.api.dto.AuditTarget;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;

import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.*;
import java.util.*;

/** Persistence adapters for existing MySQL workflows. Stored procedures own their transactions. */
@Repository
public class WorkflowRepository {
    private final JdbcTemplate jdbc;
    private final EntityManager em;

    public WorkflowRepository(JdbcTemplate jdbc, EntityManager em) {
        this.jdbc = jdbc;
        this.em = em;
    }

    public boolean canReadRoom(Long roomId, Long userId) {
        boolean member =
                userId != null
                        && (exists("SELECT id FROM admins WHERE id=?", userId)
                                || exists(
                                        "SELECT r.id FROM rooms r JOIN rental_houses h ON"
                                            + " h.id=r.house_id WHERE r.id=? AND h.landlord_id=?",
                                        roomId,
                                        userId)
                                || exists(
                                        "SELECT id FROM room_tenants WHERE room_id=? AND"
                                                + " tenant_id=?",
                                        roomId,
                                        userId));
        return member
                || exists(
                        "SELECT p.id FROM v_public_house_posts p JOIN rooms r ON r.id=p.room_id"
                            + " WHERE r.status='AVAILABLE' AND p.room_id=? AND"
                            + " p.availability_status='OPEN' AND (p.availability_expires_at IS NULL"
                            + " OR p.availability_expires_at>UTC_TIMESTAMP(6))",
                        roomId);
    }

    public void insertAudit(
            Long actor,
            AuditTarget targetType,
            Long target,
            String action,
            String reason,
            String before,
            String after) {
        String column =
                switch (targetType) {
                    case USER -> "target_user_id";
                    case POST -> "target_post_id";
                    case REPORT -> "target_report_id";
                    case LANDLORD_VERIFICATION -> "target_landlord_verification_id";
                    case TENANT_VERIFICATION -> "target_tenant_verification_id";
                };
        jdbc.update(
                "INSERT INTO moderation_actions(actor_user_id,"
                        + column
                        + ",action,reason,before_snapshot,after_snapshot,occurred_at) VALUES"
                        + " (?,?,?,?,?,?,UTC_TIMESTAMP(6))",
                actor,
                target,
                action,
                reason,
                before,
                after);
    }

    public void insertNotification(
            Long user,
            String type,
            String resource,
            Long resourceId,
            String title,
            String content,
            String key) {
        jdbc.update(
                "INSERT IGNORE INTO"
                    + " notifications(user_id,type,title,content,resource_type,resource_id,event_key)"
                    + " SELECT id,?,?,?,?,?,? FROM users WHERE id=? AND in_app_enabled=TRUE",
                type,
                title,
                content,
                resource,
                resourceId,
                key,
                user);
    }

    public boolean exists(String sql, Object... args) {
        return Boolean.TRUE.equals(
                jdbc.queryForObject("SELECT EXISTS(" + sql + ")", Boolean.class, args));
    }

    public boolean publicPost(Long id) {
        return exists(
                "SELECT p.id FROM v_public_house_posts p JOIN rooms r ON r.id=p.room_id WHERE"
                    + " p.id=? AND p.availability_status='OPEN' AND (p.availability_expires_at IS"
                    + " NULL OR p.availability_expires_at>UTC_TIMESTAMP(6)) AND"
                    + " r.status='AVAILABLE'",
                id);
    }

    public boolean contractReader(Long cid, Long uid) {
        return exists(
                "SELECT c.id FROM contracts c WHERE c.id=? AND (c.landlord_id=? OR EXISTS(SELECT 1"
                        + " FROM room_tenants m WHERE m.contract_id=c.id AND m.tenant_id=?))",
                cid,
                uid,
                uid);
    }

    public boolean representative(Long cid, Long uid) {
        return exists(
                "SELECT c.id FROM contracts c JOIN room_tenants m ON"
                        + " m.id=c.representative_room_tenant_id WHERE c.id=? AND m.tenant_id=? AND"
                        + " m.status IN ('ACTIVE','PLANNED')",
                cid,
                uid);
    }

    public Long procedure(String name, boolean output, Object... args) {
        if (!name.matches("sp_[a-z_]+")) throw new IllegalArgumentException("Unknown procedure");
        Long result =
                jdbc.execute(
                        (ConnectionCallback<Long>)
                                connection -> {
                                    int count = args.length + (output ? 1 : 0);
                                    try (CallableStatement stmt =
                                            connection.prepareCall(
                                                    "{call "
                                                            + name
                                                            + "("
                                                            + String.join(
                                                                    ",",
                                                                    Collections.nCopies(count, "?"))
                                                            + ")}")) {
                                        for (int i = 0; i < args.length; i++)
                                            stmt.setObject(i + 1, args[i]);
                                        if (output) stmt.registerOutParameter(count, Types.BIGINT);
                                        stmt.execute();
                                        return output ? stmt.getObject(count, Long.class) : null;
                                    }
                                });
        em.clear();
        return result;
    }

    public void lockContract(Long id) {
        jdbc.queryForList(
                "SELECT id FROM rooms WHERE id=(SELECT room_id FROM contracts WHERE id=?) FOR"
                        + " UPDATE",
                id);
        jdbc.queryForList("SELECT id FROM contracts WHERE id=? FOR UPDATE", id);
    }

    public <T> T current(Class<T> type, Long id) {
        T value = em.find(type, id, LockModeType.PESSIMISTIC_WRITE);
        if (value != null) em.refresh(value, LockModeType.PESSIMISTIC_WRITE);
        return value;
    }

    public PageResult<Long> page(
            OperationContext request,
            String from,
            String idColumn,
            String searchable,
            String order,
            List<Object> scope,
            Map<String, String> filters) {
        List<Object> args = new ArrayList<>(scope);
        String where = filteredFrom(request, from, searchable, args, filters);
        int page = request.positive("page", 1, Integer.MAX_VALUE),
                size = request.positive("pageSize", 20, 100);
        Long total = jdbc.queryForObject("SELECT COUNT(*) " + where, Long.class, args.toArray());
        args.add(size);
        args.add((long) (page - 1) * size);
        List<Long> ids =
                jdbc.queryForList(
                        "SELECT "
                                + idColumn
                                + " "
                                + where
                                + " ORDER BY "
                                + order
                                + " LIMIT ? OFFSET ?",
                        Long.class,
                        args.toArray());
        return new PageResult<>(ids, page, size, total);
    }

    static String filteredFrom(
            OperationContext request,
            String from,
            String searchable,
            List<Object> args,
            Map<String, String> filters) {
        StringBuilder where = new StringBuilder(from);
        String q = request.parameter("q");
        if (q == null) q = request.parameter("search");
        if (q != null && !q.isBlank() && !searchable.isBlank()) {
            where.append(" AND ").append(searchable).append(" LIKE ? ESCAPE '='");
            args.add("%" + q.trim().replace("=", "==").replace("%", "=%").replace("_", "=_") + "%");
        }
        for (var filter : filters.entrySet()) {
            String value = request.parameter(filter.getKey());
            if (value != null && !value.isBlank()) {
                where.append(" AND ").append(filter.getValue()).append("=?");
                args.add(value);
            }
        }
        return where.toString();
    }
}
