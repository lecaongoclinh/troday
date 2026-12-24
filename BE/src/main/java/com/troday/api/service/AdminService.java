package com.troday.api.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.troday.api.dto.OperationContext;
import com.troday.api.entity.*;
import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;
import com.troday.api.repository.*;
import com.troday.api.repository.jdbc.AdminQueries;
import com.troday.api.support.JsonCodec;
import com.troday.api.validation.InputNumbers;

import jakarta.transaction.Transactional;

import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class AdminService {
    private final ResultPage pages;

    private final JsonCodec json;
    private final AdminQueries queries;

    private final DomainPolicy domain;
    private final ReviewRepository reviews;
    private final ReportRepository reports;
    private final ContractTemplateRepository templates;
    private final ModerationActionRepository actions;
    private final UserRepository users;
    private final RoomTenantRepository tenants;

    public AdminService(
            ReviewRepository r,
            ReportRepository reports,
            ContractTemplateRepository t,
            ModerationActionRepository actions,
            UserRepository u,
            RoomTenantRepository tenants,
            JsonCodec json,
            AdminQueries queries,
            DomainPolicy domain,
            ResultPage pages) {
        reviews = r;
        this.reports = reports;
        templates = t;
        this.actions = actions;
        users = u;
        this.tenants = tenants;
        this.json = json;
        this.queries = queries;
        this.domain = domain;
        this.pages = pages;
    }

    public Map<String, Object> publicReviews(OperationContext context, Long roomId) {
        domain.roomReader(roomId, context.actor().userId());
        return pages.apply(
                reviews.findByRoomIdAndStatus(roomId, "PUBLISHED").stream()
                        .map(this::reviewData)
                        .toList(),
                context);
    }

    @Transactional
    public Map<String, ?> createReview(OperationContext r, JsonNode b) {
        Long me = r.actor().requireUserId();
        require(b);
        Long cid = required(b, "contractId"),
                rid = required(b, "roomId"),
                tid = required(b, "roomTenantId");
        RoomTenant rt =
                tenants.findById(tid).orElseThrow(() -> notFound("Không tìm thấy lượt cư trú"));
        if (!Set.of("ACTIVE", "LEFT").contains(rt.getStatus())
                || !Objects.equals(rt.getTenantId(), me)
                || !Objects.equals(rt.getContractId(), cid)
                || !Objects.equals(rt.getRoomId(), rid))
            throw forbidden("Chỉ người đã cư trú mới được đánh giá");
        if (reviews.existsByReviewerIdAndRoomIdAndContractId(me, rid, cid))
            throw conflict("Bạn đã đánh giá lượt cư trú này");
        int rating = InputNumbers.integer(b.get("rating"), "Điểm đánh giá");
        if (rating < 1 || rating > 5) throw bad("rating phải từ 1 đến 5");
        Review x = new Review();
        x.setReviewerId(me);
        x.setRoomId(rid);
        x.setContractId(cid);
        x.setRoomTenantId(tid);
        x.setRating(rating);
        x.setContent(text(b, "content"));
        return reviewData(reviews.save(x));
    }

    @Transactional
    public Map<String, ?> moderateReview(OperationContext r, Long id, JsonNode b) {
        Long admin = r.actor().requireAdminId();
        Review x = reviews.findById(id).orElseThrow(() -> notFound("Không tìm thấy đánh giá"));
        String d = text(b, "decision");
        if (!Set.of("HIDE", "RESTORE", "DELETE").contains(d)) throw bad("decision không hợp lệ");
        String before = x.getStatus();
        x.setStatus("HIDE".equals(d) ? "HIDDEN" : "RESTORE".equals(d) ? "PUBLISHED" : "DELETED");
        x.setHiddenById(admin);
        x.setHiddenReason(text(b, "reason"));
        x.setHiddenAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
        reviews.save(x);
        log(
                admin,
                "REVIEW_" + d,
                x.getReviewerId(),
                null,
                null,
                before,
                x.getStatus(),
                text(b, "reason"));
        return reviewData(x);
    }

    @Transactional
    public Map<String, ?> createReport(OperationContext r, JsonNode b) {
        Long me = r.actor().requireUserId();
        require(b);
        if (b.hasNonNull("targetType") && b.hasNonNull("targetId")) {
            String key =
                    switch (text(b, "targetType")) {
                        case "POST" -> "reportedPostId";
                        case "USER" -> "reportedUserId";
                        case "CONTRACT" -> "contractId";
                        case "ROOMMATE_REQUEST" -> "roommateRequestId";
                        default -> throw bad("targetType không hợp lệ");
                    };
            ((ObjectNode) b).set(key, b.get("targetId"));
        }
        if (b.hasNonNull("reportedPostId") && !domain.publicPost(required(b, "reportedPostId")))
            throw forbidden("Không được đọc đối tượng báo cáo");
        if (b.hasNonNull("contractId") && !domain.contractReader(required(b, "contractId"), me))
            throw forbidden("Không thuộc hợp đồng");
        if (b.hasNonNull("roommateRequestId")
                && !queries.existsRoommateRequestsForCreateReport(
                        required(b, "roommateRequestId"), me, me))
            throw forbidden("Không thuộc kết nối");
        int targets =
                (b.hasNonNull("reportedUserId") ? 1 : 0)
                        + (b.hasNonNull("reportedPostId") ? 1 : 0)
                        + (b.hasNonNull("contractId") ? 1 : 0)
                        + (b.hasNonNull("roommateRequestId") ? 1 : 0);
        if (targets != 1) throw bad("Phải có đúng một đối tượng báo cáo");
        Report x = new Report();
        x.setReporterId(me);
        x.setType("POST".equals(text(b, "type")) ? "VIOLATION" : text(b, "type"));
        x.setReportedUserId(longValue(b, "reportedUserId"));
        x.setReportedPostId(longValue(b, "reportedPostId"));
        x.setContractId(longValue(b, "contractId"));
        x.setRoommateRequestId(longValue(b, "roommateRequestId"));
        x.setReason(text(b, "reason"));
        if (x.getReason().isBlank()) throw bad("reason là bắt buộc");
        x = reports.saveAndFlush(x);
        if (b.has("evidenceFileIds"))
            for (JsonNode fid : b.get("evidenceFileIds")) {
                domain.activeFile(InputNumbers.id(fid, "fileIds"), me, "REPORT_EVIDENCE");
                if (queries.updateFilesForCreateReport(x.getId(), InputNumbers.id(fid, "fileIds")) != 1)
                    throw conflict("Minh chứng đã liên kết báo cáo khác");
            }
        return reportData(x, false);
    }

    public Map<String, Object> myReports(OperationContext r) {
        Long me = r.actor().requireUserId();
        return pages.apply(
                queries.findReportsPageForMyReports(List.of(me), r)
                        .map(id -> reportData(reports.findById(id).orElseThrow(), false))
                        .asMap(),
                r);
    }

    public Map<String, Object> adminReports(OperationContext r) {
        r.actor().requireAdminId();
        return pages.apply(
                queries.findReportsPageForAdminReports(List.of(), r)
                        .map(id -> reportData(reports.findById(id).orElseThrow(), true))
                        .asMap(),
                r);
    }

    public Map<String, Object> adminReport(OperationContext r, Long id) {
        r.actor().requireAdminId();
        return pages.apply(reportData(report(id), true), r);
    }

    @Transactional
    public Map<String, ?> reportDecision(OperationContext r, Long id, JsonNode b) {
        Long admin = r.actor().requireAdminId();
        Report x = report(id);
        if (Set.of("RESOLVED", "DISMISSED").contains(x.getStatus()))
            throw conflict("Báo cáo đã đóng");
        String previous = x.getStatus();
        String d = text(b, "decision");
        if (!Set.of("INVESTIGATE", "RESOLVE", "DISMISS").contains(d))
            throw bad("decision không hợp lệ");
        x.setStatus(
                "INVESTIGATE".equals(d)
                        ? "INVESTIGATING"
                        : "RESOLVE".equals(d) ? "RESOLVED" : "DISMISSED");
        x.setResolution(text(b, "resolution"));
        if (Set.of("RESOLVED", "DISMISSED").contains(x.getStatus()) && x.getResolution().isBlank())
            throw bad("resolution là bắt buộc");
        x.setHandledById(admin);
        x.setHandledAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
        Report saved = reports.save(x);
        log(admin, "REPORT_" + d, null, null, id, previous, saved.getStatus(), x.getResolution());
        return reportData(saved, true);
    }

    public Map<String, Object> users(OperationContext r) {
        r.actor().requireAdminId();
        return pages.apply(
                queries.findUsersPageForUsers(List.of(), r)
                        .map(id -> userData(users.findById(id).orElseThrow()))
                        .asMap(),
                r);
    }

    public Map<String, Object> user(OperationContext r, Long id) {
        r.actor().requireAdminId();
        return pages.apply(userData(user(id)), r);
    }

    @Transactional
    public Map<String, ?> lock(OperationContext r, Long id, JsonNode b) {
        Long admin = r.actor().requireAdminId();
        User u = user(id);
        if (!"ACTIVE".equals(u.getStatus())) throw conflict("Tài khoản không ở trạng thái ACTIVE");
        if (text(b, "reason").isBlank()) throw bad("Cần lý do khóa tài khoản");
        if (admin.equals(id)) throw bad("Không được tự khóa tài khoản");
        u.setStatus("LOCKED");
        queries.updateAuthSessionsForLock(id);
        u.setLockedAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
        u.setLockedById(admin);
        u.setLockReason(text(b, "reason"));
        User saved = users.save(u);
        log(admin, "USER_LOCK", id, null, null, "ACTIVE", "LOCKED", u.getLockReason());
        return userData(saved);
    }

    @Transactional
    public Map<String, ?> unlock(OperationContext r, Long id) {
        Long admin = r.actor().requireAdminId();
        User u = user(id);
        if (!"LOCKED".equals(u.getStatus())) throw conflict("Tài khoản không bị khóa");
        u.setStatus("ACTIVE");
        u.setLockedAt(null);
        u.setLockedById(admin);
        u.setLockReason(null);
        User saved = users.save(u);
        log(admin, "USER_UNLOCK", id, null, null, "LOCKED", "ACTIVE", "Mở khóa tài khoản");
        return userData(saved);
    }

    public Map<String, Object> templateList(OperationContext r) {
        r.actor().requireUserId();
        return pages.apply(
                (queries.existsAdminsForTemplateList(r.actor().requireUserId())
                                ? templates.findAll()
                                : templates.findByActiveTrueOrderByNameAscVersionDesc())
                        .stream().map(this::templateData).toList(),
                r);
    }

    @Transactional
    public Map<String, ?> templateCreate(OperationContext r, JsonNode b) {
        Long admin = r.actor().requireAdminId();
        require(b);
        String name = text(b, "name");
        ContractTemplate x = new ContractTemplate();
        x.setCreatedById(admin);
        x.setName(name);
        x.setContent(text(b, "content"));
        x.setVersion(
                templates
                        .findTopByNameOrderByVersionDesc(name)
                        .map(y -> y.getVersion() + 1)
                        .orElse(1));
        x.setActive(true);
        return templateData(templates.save(x));
    }

    @Transactional
    public Map<String, ?> templateUpdate(OperationContext r, Long id, JsonNode b) {
        r.actor().requireAdminId();
        ContractTemplate x =
                templates.findById(id).orElseThrow(() -> notFound("Không tìm thấy mẫu hợp đồng"));
        if (b.has("active")) x.setActive(b.get("active").asBoolean());
        if (b.has("content") || b.has("name")) throw bad("Nội dung mới cần tạo phiên bản mẫu mới");
        return templateData(templates.save(x));
    }

    public Map<String, Object> actionList(OperationContext r) {
        r.actor().requireAdminId();
        return pages.apply(
                queries.findModerationActionsPageForActionList(List.of(), r)
                        .map(id -> actionData(actions.findById(id).orElseThrow()))
                        .asMap(),
                r);
    }

    public Map<String, Object> action(OperationContext r, Long id) {
        r.actor().requireAdminId();
        return pages.apply(
                actionData(
                        actions.findById(id).orElseThrow(() -> notFound("Không tìm thấy nhật ký"))),
                r);
    }

    public Map<String, Object> dashboard(OperationContext r) {
        r.actor().requireAdminId();
        return pages.apply(
                Map.of(
                        "pendingReportCount",
                        reports.findByStatusOrderByIdAsc("PENDING").size(),
                        "pendingPostCount",
                        queries.countPostsForDashboard(),
                        "pendingIdentityCount",
                        queries.countTenantIdentityVerificationsForDashboard(),
                        "pendingLandlordCount",
                        queries.countLandlordVerificationsForDashboard(),
                        "pendingHouseCount",
                        queries.countRentalHouseVerificationsForDashboard(),
                        "userCount",
                        users.count()),
                r);
    }

    private void log(
            Long actor,
            String action,
            Long uid,
            Long pid,
            Long rid,
            String before,
            String after,
            String reason) {
        ModerationAction x = new ModerationAction();
        x.setActorUserId(actor);
        x.setAction(action);
        x.setTargetUserId(uid);
        x.setTargetPostId(pid);
        x.setTargetReportId(rid);
        x.setBeforeSnapshot(json.write(Map.of("status", Objects.toString(before, ""))));
        x.setAfterSnapshot(json.write(Map.of("status", Objects.toString(after, ""))));
        x.setReason(reason == null || reason.isBlank() ? "Không có lý do" : reason);
        x.setOccurredAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
        actions.save(x);
    }

    private Map<String, Object> reviewData(Review x) {
        return Map.of(
                "id",
                x.getId(),
                "roomId",
                x.getRoomId(),
                "rating",
                x.getRating(),
                "content",
                Objects.toString(x.getContent(), ""),
                "status",
                x.getStatus(),
                "reviewerDisplayName",
                "Người thuê");
    }

    private Map<String, Object> reportData(Report x, boolean admin) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", x.getId());
        m.put("type", x.getType());
        m.put("status", x.getStatus());
        m.put("reason", x.getReason());
        m.put("resolution", Objects.toString(x.getResolution(), ""));
        m.put("reporterId", x.getReporterId());
        m.put("createdAt", queries.findReportsForReport(x.getId()));
        m.put("evidenceFileIds", queries.findFilesForReport(x.getId()));
        {
            m.put("reportedUserId", x.getReportedUserId());
            m.put("reportedPostId", x.getReportedPostId());
            m.put("contractId", x.getContractId());
        }
        return m;
    }

    private Map<String, Object> userData(User x) {
        return Map.of(
                "id",
                x.getId(),
                "fullName",
                x.getFullName(),
                "email",
                Objects.toString(x.getEmail(), ""),
                "role",
                x.getRole(),
                "status",
                x.getStatus(),
                "lockReason",
                Objects.toString(x.getLockReason(), ""));
    }

    private Map<String, Object> templateData(ContractTemplate x) {
        return Map.of(
                "id",
                x.getId(),
                "name",
                x.getName(),
                "version",
                x.getVersion(),
                "content",
                x.getContent(),
                "active",
                x.getActive());
    }

    private Map<String, Object> actionData(ModerationAction x) {
        return Map.of(
                "id",
                x.getId(),
                "actorUserId",
                x.getActorUserId(),
                "action",
                x.getAction(),
                "reason",
                x.getReason(),
                "beforeSnapshot",
                Objects.toString(x.getBeforeSnapshot(), ""),
                "afterSnapshot",
                Objects.toString(x.getAfterSnapshot(), ""),
                "occurredAt",
                x.getOccurredAt());
    }

    private Report report(Long id) {
        return reports.findById(id).orElseThrow(() -> notFound("Không tìm thấy báo cáo"));
    }

    private User user(Long id) {
        return users.findById(id).orElseThrow(() -> notFound("Không tìm thấy tài khoản"));
    }

    private Long required(JsonNode b, String k) {
        Long x = longValue(b, k);
        if (x == null) throw bad(k + " là bắt buộc");
        return x;
    }

    private Long longValue(JsonNode b, String k) {
        return b != null && b.hasNonNull(k) ? InputNumbers.id(b.get(k), k) : null;
    }

    private String text(JsonNode b, String k) {
        return b != null && b.hasNonNull(k) ? b.get(k).asText() : "";
    }

    private void require(JsonNode b) {
        if (b == null || !b.isObject()) throw bad("JSON request là bắt buộc");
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
