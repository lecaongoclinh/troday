package com.troday.api.service;

import com.troday.api.dto.account.OccupantInvitation.EmailInvite;
import com.troday.api.entity.Contract;
import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;
import com.troday.api.integration.verification.VerificationDelivery;
import com.troday.api.repository.jdbc.OccupantInvitationQueries;
import com.troday.api.repository.jdbc.OccupantInvitationQueries.Invitation;
import jakarta.transaction.Transactional;
import jakarta.validation.Validator;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.*;
import java.text.Normalizer;
import java.time.*;
import java.util.*;

@Service
public class OccupantInvitationService {
    private final ResidentService residents;
    private final DomainPolicy domain;
    private final OccupantInvitationQueries queries;
    private final VerificationDelivery delivery;
    private final Validator validator;
    private final SecureRandom random = new SecureRandom();
    private final Map<String, Integer> attempts = new HashMap<>();
    private long minute;

    public OccupantInvitationService(ResidentService residents, DomainPolicy domain,
            OccupantInvitationQueries queries, VerificationDelivery delivery, Validator validator) {
        this.residents = residents;
        this.domain = domain;
        this.queries = queries;
        this.delivery = delivery;
        this.validator = validator;
    }

    private synchronized void limit(String key, int max) {
        long current = System.currentTimeMillis() / 60000;
        if (current != minute) {
            minute = current;
            attempts.clear();
        }
        if (attempts.merge(key, 1, Integer::sum) > max)
            throw new DomainException(Failure.RATE_LIMITED, "Bạn thao tác quá nhanh. Vui lòng thử lại sau một phút.");
    }

    private boolean email(String value) {
        return value.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+")
                && validator.validateValue(EmailInvite.class, "email", value).isEmpty();
    }

    public Map<String, ?> search(Long me, Long cid, String query) {
        Contract contract = residents.invitationContract(cid, me);
        limit("search:" + me, 60);
        limit("contract:" + cid, 40);
        query = Normalizer.normalize(query, Normalizer.Form.NFC).replaceAll("\\s+", " ");
        if (query.length() == 1)
            return Map.of("items", List.of(), "canInviteByEmail", false, "pending", false);
        boolean email = email(query);
        boolean phone = query.matches("\\+?[0-9]{9,15}");
        boolean exact = email || phone;
        var items = queries.candidates(cid, me, query, exact, query.matches("\\+?[0-9]+"));
        boolean absent = email && items.isEmpty() && !queries.registered(query);
        boolean pending = absent && queries.pending(cid, contract.getRepresentativeRoomTenantId(), query);
        return Map.of("items", items, "canInviteByEmail", absent && !pending, "pending", pending);
    }

    public List<Map<String, Object>> list(Long me, Long cid) {
        Contract contract = residents.invitationContract(cid, me);
        return queries.list(cid, me, contract.getRepresentativeRoomTenantId()).stream()
                .map(Invitation::summary).toList();
    }

    private void checkDelivery(Long sender, String email) {
        if (queries.registered(email))
            throw conflict("Email đã có tài khoản. Hãy tìm lại và chọn người nhận.");
        if (queries.recentlySent(email))
            throw new DomainException(Failure.RATE_LIMITED, "Vui lòng đợi 60 giây trước khi mời lại email này.");
        limit("send:" + sender, 5);
        delivery.requireInvitationDelivery();
    }

    @Transactional
    public Map<String, ?> create(Long me, Long cid, EmailInvite body) {
        domain.lockContract(cid);
        Contract contract = residents.invitationContract(cid, me);
        String email = body.email();
        if (!email(email)) throw new DomainException(Failure.INVALID_INPUT, "Địa chỉ email không hợp lệ.");
        String message = Objects.toString(body.message(), "");
        residents.validateInvitation(contract, body.plannedMoveInDate(), message);
        queries.expire(cid, contract.getRepresentativeRoomTenantId());
        if (queries.pending(cid, contract.getRepresentativeRoomTenantId(), email))
            throw conflict("Đã có thư mời đang chờ đăng ký.");
        checkDelivery(me, email);
        long id = queries.create(contract, me, email, body.plannedMoveInDate(), message, LocalDateTime.now(ZoneOffset.UTC));
        return queries.find(id, false).orElseThrow().summary();
    }

    private Invitation lock(Invitation first) {
        domain.lockContract(first.contractId());
        Invitation current = queries.find(first.id(), true).orElseThrow(this::invalid);
        if (!"PENDING_REGISTRATION".equals(current.status())
                || !current.expires().isAfter(LocalDateTime.now(ZoneOffset.UTC))) throw invalid();
        return current;
    }

    private Contract currentContract(Invitation invite) {
        Contract c = residents.invitationContract(invite.contractId(), invite.sender());
        if (!Objects.equals(c.getRepresentativeRoomTenantId(), invite.representative()))
            throw conflict("Đại diện hợp đồng đã thay đổi.");
        return c;
    }

    @Transactional
    public Map<String, ?> manage(Long me, Long id, boolean resend) {
        Invitation first = queries.find(id, false).filter(i -> me == i.sender()).orElseThrow(this::invalid);
        Invitation current = lock(first);
        currentContract(current);
        if (resend) {
            checkDelivery(me, current.email());
            queries.resend(id, LocalDateTime.now(ZoneOffset.UTC));
        } else {
            queries.cancel(id);
        }
        return queries.find(id, false).orElseThrow().summary();
    }

    @Transactional
    public Map<String, ?> claim(Long me, String token) {
        limit("claim:" + me, 20);
        String hash = digest(token);
        Invitation invite = lock(queries.findByToken(hash).orElseThrow(this::invalid));
        if (!hash.equals(invite.hash())) throw invalid();
        if (!queries.activeTenant(me, invite.email()))
            throw new DomainException(Failure.FORBIDDEN, "Hãy đăng nhập tài khoản người thuê có email được mời.");
        Contract c = currentContract(invite);
        var join = residents.invite(c, invite.sender(), me, invite.date(), invite.message(), invite.consent());
        queries.claimed(invite.id(), (Long) join.get("id"));
        return join;
    }

    public void expireDue() {
        queries.expireDue();
    }

    public void deliverNext() {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        String hash = digest(token);
        var next = queries.reserve(hash);
        if (next.isEmpty()) return;
        Invitation invite = next.get();
        boolean success = false;
        try {
            currentContract(invite);
            delivery.invite(invite.email(), token, invite.expires().toInstant(ZoneOffset.UTC),
                    "occupant-" + invite.id() + "-" + invite.queued().toInstant(ZoneOffset.UTC).toEpochMilli());
            success = true;
        } catch (DomainException ignored) {
            // The sender can see FAILED and retry. Do not log email addresses or tokens.
        } finally {
            queries.delivered(hash, success);
        }
    }

    private String digest(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.US_ASCII)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private DomainException invalid() {
        return conflict("Lời mời không hợp lệ, đã dùng, đã rút hoặc hết hạn.");
    }

    private DomainException conflict(String message) {
        return new DomainException(Failure.CONFLICT, message);
    }
}
