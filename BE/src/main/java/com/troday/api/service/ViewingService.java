package com.troday.api.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.troday.api.dto.OperationContext;
import com.troday.api.entity.*;
import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;
import com.troday.api.repository.*;
import com.troday.api.repository.jdbc.ViewingQueries;
import com.troday.api.validation.InputNumbers;

import org.springframework.stereotype.Service;

import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class ViewingService {
    private final ResultPage pages;

    private final ViewingQueries queries;

    private final DomainPolicy domain;
    private final ViewingProposalRepository proposals;
    private final ViewingRepository viewings;
    private final RoomRepository rooms;
    private final RentalHouseRepository houses;
    private final ConversationParticipantRepository participants;

    public ViewingService(
            ViewingProposalRepository p,
            ViewingRepository v,
            RoomRepository r,
            RentalHouseRepository h,
            ConversationParticipantRepository cp,
            ViewingQueries queries,
            DomainPolicy domain,
            ResultPage pages) {
        proposals = p;
        viewings = v;
        rooms = r;
        houses = h;
        participants = cp;
        this.queries = queries;
        this.domain = domain;
        this.pages = pages;
    }

    public Map<String, Object> proposalList(OperationContext r) {
        Long me = r.actor().requireUserId();
        String status = r.parameter("status");
        return pages.apply(
                proposals.findByTenantIdOrLandlordIdOrderByStartsAtDesc(me, me).stream()
                        .filter(p -> status == null || status.equals(effectiveStatus(p)))
                        .map(this::proposalData)
                        .toList(),
                r);
    }

    public Map<String, ?> createProposal(OperationContext r, JsonNode b) {
        Long tenant = r.actor().requireUserId();
        Long id =
                queries.requestViewing(
                        requiredLong(b, "conversationId"),
                        requiredLong(b, "roomId"),
                        tenant,
                        parseTime(text(b, "startsAt")),
                        duration(b),
                        text(b, "notes"),
                        text(b, "clientRequestKey"));
        return proposalData(proposals.findById(id).orElseThrow());
    }

    public Map<String, ?> proposalDecision(OperationContext r, Long id, JsonNode b) {
        r.actor().requireUserId();
        Long viewingId =
                queries.reviewViewingProposal(
                        id, r.actor().requireUserId(), text(b, "decision"), text(b, "reason"));
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("proposal", proposalData(proposals.findById(id).orElseThrow()));
        out.put(
                "viewing",
                viewingId == null ? null : viewingData(viewings.findById(viewingId).orElseThrow()));
        return out;
    }

    public Map<String, ?> withdrawProposal(OperationContext r, Long id) {
        queries.withdrawViewingProposal(id, r.actor().requireUserId());
        return proposalData(proposals.findById(id).orElseThrow());
    }

    public Map<String, Object> viewingList(OperationContext r) {
        Long me = r.actor().requireUserId();
        String status = r.parameter("status");
        return pages.apply(
                viewings.findByTenantIdOrCreatedByIdOrderByStartsAtDesc(me, me).stream()
                        .filter(v -> status == null || status.equals(v.getStatus()))
                        .map(this::viewingData)
                        .toList(),
                r);
    }

    public Map<String, Object> viewingDetail(OperationContext r, Long id) {
        return pages.apply(viewingData(memberViewing(r, id)), r);
    }

    public Map<String, ?> createViewing(OperationContext r, JsonNode b) {
        Long id =
                queries.scheduleViewing(
                        requiredLong(b, "conversationId"),
                        requiredLong(b, "roomId"),
                        requiredLong(b, "tenantId"),
                        r.actor().requireUserId(),
                        parseTime(text(b, "startsAt")),
                        duration(b),
                        text(b, "notes"));
        return viewingData(viewings.findById(id).orElseThrow());
    }

    public Map<String, ?> attendance(OperationContext r, Long id, JsonNode b) {
        memberViewing(r, id);
        queries.setViewingOutcome(
                id, r.actor().requireUserId(), text(b, "outcome"), text(b, "reason"));
        return viewingData(viewings.findById(id).orElseThrow());
    }

    public Map<String, ?> cancel(OperationContext r, Long id, JsonNode b) {
        memberViewing(r, id);
        queries.setViewingOutcome2(id, r.actor().requireUserId(), text(b, "reason"));
        return viewingData(viewings.findById(id).orElseThrow());
    }

    public Map<String, ?> rentalDecision(OperationContext r, Long id, JsonNode b) {
        memberViewing(r, id);
        String action = text(b, "decision");
        if ("WITHDRAWN".equals(action)) action = "WITHDRAW";
        queries.setViewingOutcome3(id, r.actor().requireUserId(), action, text(b, "reason"));
        return viewingData(viewings.findById(id).orElseThrow());
    }

    private String effectiveStatus(ViewingProposal p) {
        return "PENDING".equals(p.getStatus())
                        && !p.getStartsAt()
                                .isAfter(
                                        LocalDateTime.now(ZoneOffset.UTC)
                                                .truncatedTo(ChronoUnit.MICROS))
                ? "EXPIRED"
                : p.getStatus();
    }

    private Viewing toViewing(ViewingProposal p) {
        Viewing v = new Viewing();
        v.setRoomId(p.getRoomId());
        v.setHouseId(p.getHouseId());
        v.setConversationId(p.getConversationId());
        v.setTenantId(p.getTenantId());
        v.setCreatedById(p.getLandlordId());
        v.setStartsAt(p.getStartsAt());
        v.setEndsAt(p.getEndsAt());
        v.setNotes(p.getNotes());
        return v;
    }

    private Viewing memberViewing(OperationContext r, Long id) {
        Long me = r.actor().requireUserId();
        Viewing v = viewings.findById(id).orElseThrow(() -> notFound("Không tìm thấy lịch xem"));
        if (!v.getTenantId().equals(me) && !v.getCreatedById().equals(me))
            throw forbidden("Không có quyền xem lịch");
        return v;
    }

    private boolean participant(Long c, Long u) {
        return participants.findByConversationIdAndUserId(c, u).isPresent();
    }

    private boolean overlap(Long room, LocalDateTime start, LocalDateTime end, Long ignored) {
        return viewings.findByRoomIdAndStatus(room, "SCHEDULED").stream()
                .anyMatch(
                        v ->
                                !Objects.equals(v.getId(), ignored)
                                        && v.getStartsAt().isBefore(end)
                                        && v.getEndsAt().isAfter(start));
    }

    private int duration(JsonNode b) {
        int n = InputNumbers.integer(b.path("durationMinutes"), "Thời lượng xem phòng");
        if (!Set.of(30, 60, 90, 120).contains(n))
            throw bad("durationMinutes phải là 30, 60, 90 hoặc 120");
        return n;
    }

    private LocalDateTime parseTime(String raw) {
        try {
            return OffsetDateTime.parse(raw)
                    .withOffsetSameInstant(ZoneOffset.UTC)
                    .toLocalDateTime();
        } catch (Exception e) {
            throw bad("startsAt cần múi giờ, ví dụ +07:00");
        }
    }

    private boolean future(LocalDateTime x) {
        return x.isAfter(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
    }

    private Map<String, Object> proposalData(ViewingProposal p) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", p.getId());
        m.put("roomId", p.getRoomId());
        m.put("houseId", p.getHouseId());
        m.put("conversationId", p.getConversationId());
        m.put("tenantId", p.getTenantId());
        m.put("landlordId", p.getLandlordId());
        m.put("startsAt", p.getStartsAt());
        m.put("endsAt", p.getEndsAt());
        m.put("status", effectiveStatus(p));
        m.put("effectiveStatus", effectiveStatus(p));
        m.put("scheduledViewingId", p.getScheduledViewingId());
        m.put("rejectionReason", p.getRejectionReason());
        return m;
    }

    private Map<String, Object> viewingData(Viewing v) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", v.getId());
        m.put("roomId", v.getRoomId());
        m.put("houseId", v.getHouseId());
        m.put("conversationId", v.getConversationId());
        m.put("tenantId", v.getTenantId());
        m.put("createdById", v.getCreatedById());
        m.put("startsAt", v.getStartsAt());
        m.put("endsAt", v.getEndsAt());
        m.put("status", v.getStatus());
        m.put("rentalDecision", v.getRentalDecision());
        m.put("attendanceConfirmedAt", v.getAttendanceConfirmedAt());
        m.put("cancelledAt", v.getCancelledAt());
        m.put("cancellationReason", v.getCancellationReason());
        return m;
    }

    private Long requiredLong(JsonNode b, String k) {
        if (b == null || !b.hasNonNull(k)) throw bad(k + " là bắt buộc");
        return InputNumbers.id(b.get(k), k);
    }

    private String text(JsonNode b, String k) {
        return b != null && b.hasNonNull(k) ? b.get(k).asText() : "";
    }

    private DomainException bad(String m) {
        return new DomainException(Failure.INVALID_INPUT, m);
    }

    private DomainException conflict(String m) {
        return new DomainException(Failure.CONFLICT, m);
    }

    private DomainException forbidden(String m) {
        return new DomainException(Failure.FORBIDDEN, m);
    }

    private DomainException notFound(String m) {
        return new DomainException(Failure.NOT_FOUND, m);
    }
}
