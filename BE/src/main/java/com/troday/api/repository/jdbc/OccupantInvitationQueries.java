package com.troday.api.repository.jdbc;

import com.troday.api.dto.account.OccupantInvitation.Candidate;
import com.troday.api.entity.Contract;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.simple.SimpleJdbcInsert;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.*;
import java.util.*;

@Repository
public class OccupantInvitationQueries {
    private final JdbcTemplate jdbc;
    private final SimpleJdbcInsert insert;

    public OccupantInvitationQueries(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
        insert = new SimpleJdbcInsert(jdbc).withTableName("occupant_email_invitations")
                .usingGeneratedKeyColumns("id").usingColumns("contract_id", "requested_by_id",
                        "representative_room_tenant_id", "representative_consented_at", "email",
                        "planned_move_in_date", "message", "queued_at", "expires_at");
    }

    public List<Candidate> candidates(long cid, long sender, String query, boolean exact, boolean phone) {
        String contact = phone ? "u.phone_number" : "u.email";
        String match = exact ? contact + " = ?" : """
                EXISTS (SELECT 1 FROM roommate_requests r
                        WHERE r.status='ACCEPTED' AND r.ended_at IS NULL
                          AND r.pair_low_id=LEAST(?,u.id) AND r.pair_high_id=GREATEST(?,u.id))
                AND (?='' OR LOCATE(?, %s)=1 OR u.full_name LIKE ? ESCAPE '!')
                """.formatted(contact);
        String sql = """
                SELECT u.id, u.full_name, %s AS contact FROM users u JOIN tenants t ON t.id=u.id
                WHERE u.status='ACTIVE' AND u.id<>? AND %s
                  AND NOT EXISTS (SELECT 1 FROM room_tenants m WHERE m.tenant_id=u.id
                      AND (m.status='ACTIVE' OR (m.contract_id=? AND m.status='PLANNED')))
                  AND NOT EXISTS (SELECT 1 FROM occupant_join_requests j
                      WHERE j.contract_id=? AND j.applicant_id=u.id
                        AND (j.status IN ('PENDING_CONSENT','PENDING_LANDLORD')
                          OR (j.status='APPROVED' AND j.hold_expires_at>UTC_TIMESTAMP(6))))
                ORDER BY u.full_name, u.id LIMIT 5
                """.formatted(contact, match);
        // Keep contact prefixes at three characters, but allow short names such as An and Hà.
        String prefix = query.length() >= 3 ? query : null;
        String namePattern = "%" + query.replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%";
        Object[] args = exact ? new Object[]{sender, query, cid, cid}
                : new Object[]{sender, sender, sender, query, prefix, namePattern, cid, cid};
        return jdbc.query(sql, (rs, i) -> new Candidate(rs.getLong("id"), rs.getString("full_name"),
                mask(rs.getString("contact"))), args);
    }

    private String mask(String contact) {
        if (contact == null || contact.isBlank()) return "";
        int at = contact.indexOf('@');
        return at > 0 ? contact.substring(0, Math.min(3, at)) + "***" + contact.substring(at)
                : "***" + contact.substring(Math.max(0, contact.length() - 4));
    }

    public boolean registered(String email) {
        return !jdbc.queryForList("SELECT id FROM users WHERE email=?", Long.class, email).isEmpty();
    }

    public boolean activeTenant(long id, String email) {
        return jdbc.queryForList("""
                SELECT u.email FROM users u JOIN tenants t ON t.id=u.id
                WHERE u.id=? AND u.status='ACTIVE' FOR UPDATE
                """, String.class, id).stream().anyMatch(email::equalsIgnoreCase);
    }

    public boolean pending(long cid, long representative, String email) {
        return !jdbc.queryForList("""
                SELECT id FROM occupant_email_invitations
                WHERE contract_id=? AND representative_room_tenant_id=? AND open_email=? AND expires_at>UTC_TIMESTAMP(6)
                """, Long.class, cid, representative, email).isEmpty();
    }

    public boolean recentlySent(String email) {
        return !jdbc.queryForList("""
                SELECT id FROM occupant_email_invitations WHERE email=?
                AND queued_at>UTC_TIMESTAMP(6)-INTERVAL 60 SECOND LIMIT 1
                """, Long.class, email).isEmpty();
    }

    public void expire(long cid, long representative) {
        jdbc.update("""
                UPDATE occupant_email_invitations SET status='EXPIRED', token_hash=NULL
                WHERE contract_id=? AND status='PENDING_REGISTRATION'
                AND (expires_at<=UTC_TIMESTAMP(6) OR representative_room_tenant_id<>?)
                """, cid, representative);
    }

    public void expireDue() {
        jdbc.update("""
                UPDATE occupant_email_invitations i JOIN contracts c ON c.id=i.contract_id
                SET i.status='EXPIRED', i.token_hash=NULL
                WHERE i.status='PENDING_REGISTRATION' AND
                    (i.expires_at<=UTC_TIMESTAMP(6) OR c.status<>'ACTIVE'
                     OR c.end_date<DATE(UTC_TIMESTAMP()+INTERVAL 7 HOUR)
                     OR NOT (i.representative_room_tenant_id <=> c.representative_room_tenant_id))
                """);
    }

    public long create(Contract c, long sender, String email, LocalDate date, String message, LocalDateTime now) {
        return insert.executeAndReturnKey(Map.of(
                "contract_id", c.getId(), "requested_by_id", sender,
                "representative_room_tenant_id", c.getRepresentativeRoomTenantId(),
                "representative_consented_at", now, "email", email, "planned_move_in_date", date,
                "message", message, "queued_at", now, "expires_at", now.plusHours(48))).longValue();
    }

    public record Invitation(long id, long contractId, long sender, long representative,
            String email, String hash, LocalDate date, String message, LocalDateTime consent,
            LocalDateTime expires, String status, String delivery, LocalDateTime queued) {
        public Map<String, Object> summary() {
            return Map.of("id", id, "email", email, "status", status,
                    "plannedMoveInDate", date, "expiresAt", expires.toInstant(ZoneOffset.UTC),
                    "deliveryStatus", delivery, "resendAfter", queued.plusSeconds(60).toInstant(ZoneOffset.UTC));
        }
    }

    private Invitation read(ResultSet rs, int index) throws SQLException {
        return new Invitation(rs.getLong("id"), rs.getLong("contract_id"), rs.getLong("requested_by_id"),
                rs.getLong("representative_room_tenant_id"), rs.getString("email"), rs.getString("token_hash"),
                rs.getObject("planned_move_in_date", LocalDate.class), rs.getString("message"),
                rs.getObject("representative_consented_at", LocalDateTime.class),
                rs.getObject("expires_at", LocalDateTime.class), rs.getString("status"),
                rs.getString("delivery_status"), rs.getObject("queued_at", LocalDateTime.class));
    }

    public List<Invitation> list(long cid, long sender, long representative) {
        return jdbc.query("""
                SELECT * FROM occupant_email_invitations
                WHERE contract_id=? AND requested_by_id=? AND representative_room_tenant_id=?
                  AND status='PENDING_REGISTRATION' AND expires_at>UTC_TIMESTAMP(6)
                ORDER BY id DESC
                """, this::read, cid, sender, representative);
    }

    public Optional<Invitation> findByToken(String hash) {
        return jdbc.query("SELECT * FROM occupant_email_invitations WHERE token_hash=?", this::read, hash)
                .stream().findFirst();
    }

    public Optional<Invitation> find(long id, boolean lock) {
        return jdbc.query("SELECT * FROM occupant_email_invitations WHERE id=?" + (lock ? " FOR UPDATE" : ""),
                this::read, id).stream().findFirst();
    }

    public void resend(long id, LocalDateTime now) {
        jdbc.update("""
                UPDATE occupant_email_invitations SET delivery_status='QUEUED', token_hash=NULL,
                    queued_at=?, expires_at=?, send_count=send_count+1 WHERE id=?
                """, now, now.plusHours(48), id);
    }

    public void cancel(long id) {
        jdbc.update("UPDATE occupant_email_invitations SET status='CANCELLED', token_hash=NULL WHERE id=?", id);
    }

    public void claimed(long id, long joinId) {
        jdbc.update("""
                UPDATE occupant_email_invitations SET status='CLAIMED', token_hash=NULL,
                join_request_id=?, claimed_at=UTC_TIMESTAMP(6) WHERE id=?
                """, joinId, id);
    }

    // Reserve a single committed row. Never hold database locks while contacting the mail provider.
    public Optional<Invitation> reserve(String hash) {
        int updated = jdbc.update("""
                UPDATE occupant_email_invitations SET delivery_status='SENDING', token_hash=?,
                    sending_at=UTC_TIMESTAMP(6)
                WHERE status='PENDING_REGISTRATION' AND expires_at>UTC_TIMESTAMP(6)
                  AND (delivery_status='QUEUED' OR
                       (delivery_status='SENDING' AND sending_at<UTC_TIMESTAMP(6)-INTERVAL 2 MINUTE))
                ORDER BY queued_at, id LIMIT 1
                """, hash);
        return updated == 1 ? findByToken(hash) : Optional.empty();
    }

    public void delivered(String hash, boolean success) {
        jdbc.update("""
                UPDATE occupant_email_invitations SET delivery_status=?,
                    last_sent_at=IF(?,UTC_TIMESTAMP(6),last_sent_at), token_hash=IF(?,token_hash,NULL)
                WHERE token_hash=? AND delivery_status='SENDING'
                """, success ? "SENT" : "FAILED", success, success, hash);
    }
}
