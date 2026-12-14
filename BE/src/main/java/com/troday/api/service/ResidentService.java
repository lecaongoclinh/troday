package com.troday.api.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.troday.api.dto.OperationContext;
import com.troday.api.dto.account.ApplicantIdentifier;
import com.troday.api.entity.*;
import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;
import com.troday.api.repository.*;
import com.troday.api.repository.jdbc.ResidentQueries;

import jakarta.transaction.Transactional;

import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class ResidentService {
    private final ResultPage pages;

    private final ResidentQueries queries;

    private final DomainPolicy domain;
    private final ContractRepository contracts;
    private final RoomTenantRepository members;
    private final OccupantJoinRequestRepository joins;
    private final RepresentativeHistoryRepository history;

    public ResidentService(
            ContractRepository c,
            RoomTenantRepository m,
            OccupantJoinRequestRepository j,
            RepresentativeHistoryRepository h,
            ResidentQueries queries,
            DomainPolicy domain,
            ResultPage pages) {
        contracts = c;
        members = m;
        joins = j;
        history = h;
        this.queries = queries;
        this.domain = domain;
        this.pages = pages;
    }

    public Map<String, Object> residents(OperationContext r) {
        Long me = r.actor().requireUserId();
        return pages.apply(
                queries.findRoomTenantsPageForResidents(List.of(me), r)
                        .map(id -> memberData(members.findById(id).orElseThrow()))
                        .asMap(),
                r);
    }

    public Map<String, Object> contractMembers(OperationContext r, Long cid) {
        access(r, cid);
        return pages.apply(
                members.findAll().stream()
                        .filter(x -> cid.equals(x.getContractId()))
                        .map(this::memberData)
                        .toList(),
                r);
    }

    public Object export(OperationContext r) {
        return residents(r);
    }

    public Map<String, Object> joinList(OperationContext r) {
        Long me = r.actor().requireUserId();
        String status = r.parameter("status");
        return pages.apply(
                joins.findAll().stream()
                        .filter(x -> status == null || status.equals(joinStatus(x)))
                        .sorted(Comparator.comparing(OccupantJoinRequest::getId).reversed())
                        .filter(
                                x ->
                                        x.getApplicantId().equals(me)
                                                || x.getRequestedById().equals(me)
                                                || domain.representative(x.getContractId(), me)
                                                || contracts
                                                        .findById(x.getContractId())
                                                        .map(
                                                                c ->
                                                                        Objects.equals(
                                                                                c.getLandlordId(),
                                                                                me))
                                                        .orElse(false))
                        .map(this::joinData)
                        .toList(),
                r);
    }

    @Transactional
    public Map<String, ?> createJoin(OperationContext r, JsonNode body) {
        Long requester = r.actor().requireUserId();
        Long contractId = requiredLong(body, "contractId");
        domain.lockContract(contractId);
        Contract contract = access(r, contractId);
        if (!"ACTIVE".equals(contract.getStatus()))
            throw conflict("Hợp đồng chưa sẵn sàng thêm người");
        if (!domain.representative(contractId, requester))
            throw forbidden("Chỉ đại diện mới được đề nghị thêm người");

        Long applicant = findJoinApplicant(body);
        if (requester.equals(applicant)) throw bad("Hãy chọn một người khác với đại diện hợp đồng");
        LocalDate moveIn = date(body, "plannedMoveInDate");
        if (moveIn.isBefore(contract.getStartDate()) || moveIn.isAfter(contract.getEndDate())) {
            throw bad("Ngày dự kiến vào ở phải nằm trong thời hạn hợp đồng");
        }
        if (queries.existsRoomTenantsForCreateJoin(applicant, contractId)) {
            throw conflict("Người được mời đang có lượt ở hoặc đã có tên trong hợp đồng");
        }
        if (joins.findByContractIdOrderByIdDesc(contractId).stream()
                .anyMatch(
                        x ->
                                x.getApplicantId().equals(applicant)
                                        && Set.of("PENDING_CONSENT", "PENDING_LANDLORD", "APPROVED")
                                                .contains(joinStatus(x)))) {
            throw conflict("Đã có yêu cầu đang mở cho người này");
        }
        queries.updateOccupantJoinRequestsForCreateJoin(contractId, applicant);
        OccupantJoinRequest join = new OccupantJoinRequest();
        join.setContractId(contractId);
        join.setApplicantId(applicant);
        join.setRequestedById(requester);
        join.setRepresentativeRoomTenantId(contract.getRepresentativeRoomTenantId());
        join.setPlannedMoveInDate(moveIn);
        join.setMessage(text(body, "message"));
        if (body.path("representativeConsent").isBoolean()
                && body.path("representativeConsent").asBoolean()) {
            join.setRepresentativeConsentedById(requester);
            join.setRepresentativeConsentedAt(now());
        }
        joins.saveAndFlush(join);
        domain.notifyUser(
                applicant,
                "OCCUPANT_JOIN_INVITED",
                "OCCUPANT_JOIN_REQUEST",
                join.getId(),
                "Lời mời vào ở",
                "Mở mục Hợp đồng để xem thông tin và phản hồi.",
                "join-invited:" + join.getId());
        return joinData(join);
    }

    private Long findJoinApplicant(JsonNode body) {
        boolean byId = body.hasNonNull("applicantId");
        String contact = text(body, "applicantContact").strip();
        boolean byContact = !contact.isEmpty();
        if (byId == byContact)
            throw bad("Chọn một kết nối hoặc nhập email/số điện thoại đăng nhập");
        ApplicantIdentifier identifier =
                byId
                        ? ApplicantIdentifier.USER_ID
                        : contact.contains("@")
                                ? ApplicantIdentifier.EMAIL
                                : ApplicantIdentifier.PHONE;
        Object value = byId ? requiredLong(body, "applicantId") : contact;
        return Optional.ofNullable(queries.findTenantsForFindJoinApplicant(identifier, value))
                .orElseThrow(
                        () ->
                                bad(
                                        "Thông tin người được mời chưa khớp với tài khoản người"
                                                + " thuê đang hoạt động"));
    }

    @Transactional
    public Object consent(OperationContext r, Long id, JsonNode body) {
        Long me = r.actor().requireUserId();
        OccupantJoinRequest join = lockJoin(id);
        if (body == null || !body.path("consent").isBoolean())
            throw bad("Chọn đồng ý hoặc từ chối lời mời");
        if (!body.path("consent").asBoolean()) return cancelJoin(me, join, text(body, "reason"));
        if (!Set.of("PENDING_CONSENT", "PENDING_LANDLORD").contains(join.getStatus()))
            throw conflict("Yêu cầu không còn chờ phản hồi");
        Contract contract = contracts.findById(join.getContractId()).orElseThrow();
        if (!"ACTIVE".equals(contract.getStatus())
                || !Objects.equals(
                        contract.getRepresentativeRoomTenantId(),
                        join.getRepresentativeRoomTenantId())) {
            throw conflict("Hợp đồng hoặc người đại diện đã thay đổi");
        }
        if (me.equals(join.getApplicantId())) {
            if (join.getApplicantConsentedAt() == null) {
                join.setApplicantConsentedById(me);
                join.setApplicantConsentedAt(now());
            }
        } else if (me.equals(join.getRequestedById())
                && domain.representative(contract.getId(), me)) {
            if (join.getRepresentativeConsentedAt() == null) {
                join.setRepresentativeConsentedById(me);
                join.setRepresentativeConsentedAt(now());
            }
        } else {
            throw forbidden("Không thuộc yêu cầu này");
        }
        if ("PENDING_CONSENT".equals(join.getStatus())
                && join.getRepresentativeConsentedAt() != null
                && join.getApplicantConsentedAt() != null) {
            join.setStatus("PENDING_LANDLORD");
            domain.notifyUser(
                    contract.getLandlordId(),
                    "OCCUPANT_JOIN_PENDING",
                    "OCCUPANT_JOIN_REQUEST",
                    id,
                    "Yêu cầu thêm người ở ghép",
                    "Mở mục Hợp đồng để duyệt yêu cầu thêm người.",
                    "join-pending:" + id);
        }
        return joinData(joins.save(join));
    }

    @Transactional
    public Object cancel(OperationContext r, Long id, JsonNode body) {
        return cancelJoin(r.actor().requireUserId(), lockJoin(id), text(body, "reason"));
    }

    private Map<String, ?> cancelJoin(Long me, OccupantJoinRequest join, String reason) {
        if (!me.equals(join.getRequestedById()) && !me.equals(join.getApplicantId()))
            throw forbidden("Không có quyền hủy");
        if (!Set.of("PENDING_CONSENT", "PENDING_LANDLORD").contains(join.getStatus()))
            throw conflict("Yêu cầu không thể hủy");
        join.setStatus("CANCELLED");
        join.setCancelledById(me);
        join.setCancelledAt(now());
        join.setCancellationReason(reason);
        return joinData(joins.save(join));
    }

    private OccupantJoinRequest lockJoin(Long id) {
        Long contractId = join(id).getContractId();
        domain.lockContract(contractId);
        OccupantJoinRequest current = domain.current(OccupantJoinRequest.class, id);
        if (current == null) throw notFound("Không tìm thấy yêu cầu thêm người");
        return current;
    }

    private LocalDateTime now() {
        return LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS);
    }

    public Map<String, ?> approve(OperationContext r, Long id) {
        join(id);
        queries.approveOccupantJoin(id, r.actor().requireUserId());
        return joinData(join(id));
    }

    @Transactional
    public Map<String, ?> reject(OperationContext r, Long id, JsonNode b) {
        Long owner = r.actor().requireUserId();
        OccupantJoinRequest x = lockJoin(id);
        Contract c = access(r, x.getContractId());
        if (!Objects.equals(c.getLandlordId(), owner)) throw forbidden("Chỉ chủ trọ được từ chối");
        if (!"PENDING_LANDLORD".equals(x.getStatus())) throw conflict("Yêu cầu chưa đủ consent");
        x.setStatus("REJECTED");
        x.setReviewedById(owner);
        x.setReviewedAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
        x.setRejectionReason(text(b, "reason"));
        if (x.getRejectionReason().isBlank()) throw bad("reason là bắt buộc");
        return joinData(joins.save(x));
    }

    public Map<String, ?> cancelHold(OperationContext r, Long id, JsonNode b) {
        join(id);
        queries.cancelJoinHold(id, r.actor().requireUserId(), text(b, "reason"));
        return joinData(join(id));
    }

    public Map<String, ?> complete(OperationContext r, Long id) {
        join(id);
        queries.completeOccupantJoin(id, r.actor().requireUserId());
        OccupantJoinRequest x = join(id);
        return Map.of(
                "request",
                joinData(x),
                "member",
                memberData(members.findById(x.getCompletedRoomTenantId()).orElseThrow()));
    }

    public Map<String, ?> moveOut(OperationContext r, Long cid, Long mid, JsonNode b) {
        access(r, cid);
        LocalDate d =
                b != null && b.hasNonNull("moveOutDate")
                        ? date(b, "moveOutDate")
                        : LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));
        queries.moveOut(cid, mid, d, r.actor().requireUserId());
        Contract c = contracts.findById(cid).orElseThrow();
        return Map.of(
                "member",
                memberData(members.findById(mid).orElseThrow()),
                "contractStatus",
                c.getStatus(),
                "roomStatus",
                queries.findRoomsForMoveOut(c.getRoomId()));
    }

    public Map<String, Object> candidates(OperationContext r, Long cid) {
        Contract c = access(r, cid);
        if (!Objects.equals(c.getLandlordId(), r.actor().requireUserId()))
            throw forbidden("Chỉ chủ trọ được xem");
        return pages.apply(
                members.findAll().stream()
                        .filter(
                                x ->
                                        cid.equals(x.getContractId())
                                                && "ACTIVE".equals(x.getStatus())
                                                && x.getTenantId() != null
                                                && queries.existsUsersForCandidates(x.getTenantId())
                                                && !x.getId()
                                                        .equals(c.getRepresentativeRoomTenantId()))
                        .map(this::memberData)
                        .toList(),
                r);
    }

    public Map<String, Object> representativeHistory(OperationContext r, Long cid) {
        access(r, cid);
        return pages.apply(
                history.findByContractIdOrderByStartedAtDesc(cid).stream()
                        .map(this::historyData)
                        .toList(),
                r);
    }

    public Map<String, ?> handover(OperationContext r, Long cid, JsonNode b) {
        access(r, cid);
        queries.handoverRepresentative(
                cid,
                requiredLong(b, "departingMemberId"),
                requiredLong(b, "successorMemberId"),
                r.actor().requireUserId(),
                text(b, "reason"),
                b.path("consentRecorded").asBoolean());
        return Map.of(
                "contractId", cid, "representativeMemberId", requiredLong(b, "successorMemberId"));
    }

    public byte[] exportCsv(OperationContext r) {
        Long owner = r.actor().requireUserId();
        StringBuilder csv = new StringBuilder("\uFEFFMã,Hợp đồng,Phòng,Họ tên,Ngày vào ở\r\n");
        for (RoomTenant m : members.findAll()) {
            Contract c = contracts.findById(m.getContractId()).orElse(null);
            if (c == null
                    || !Objects.equals(c.getLandlordId(), owner)
                    || !"ACTIVE".equals(m.getStatus())) continue;
            if (r.parameter("houseId") != null
                    && !r.parameter("houseId").equals(String.valueOf(c.getHouseId()))) continue;
            if (r.parameter("roomId") != null
                    && !r.parameter("roomId").equals(String.valueOf(m.getRoomId()))) continue;
            String q = Objects.toString(r.parameter("q"), "").toLowerCase(Locale.ROOT);
            if (!m.getFullName().toLowerCase(Locale.ROOT).contains(q)) continue;
            csv.append(csvCell(m.getId()))
                    .append(',')
                    .append(csvCell(m.getContractId()))
                    .append(',')
                    .append(csvCell(m.getRoomId()))
                    .append(',')
                    .append(csvCell(m.getFullName()))
                    .append(',')
                    .append(csvCell(m.getMoveInDate()))
                    .append("\r\n");
        }
        return csv.toString().getBytes(StandardCharsets.UTF_8);
    }

    private String csvCell(Object value) {
        String s = Objects.toString(value, "");
        if (!s.stripLeading().isEmpty() && "=+@-".indexOf(s.stripLeading().charAt(0)) >= 0)
            s = "'" + s;
        return "\"" + s.replace("\"", "\"\"") + "\"";
    }

    private Contract access(OperationContext r, Long cid) {
        Long me = r.actor().requireUserId();
        Contract c = contracts.findById(cid).orElseThrow(() -> notFound("Không tìm thấy hợp đồng"));
        if (!domain.contractReader(cid, me)) throw forbidden("Không có quyền");
        return c;
    }

    private OccupantJoinRequest join(Long id) {
        return joins.findById(id).orElseThrow(() -> notFound("Không tìm thấy yêu cầu"));
    }

    private LocalDate date(JsonNode b, String k) {
        try {
            return LocalDate.parse(text(b, k));
        } catch (Exception e) {
            throw bad(k + " không hợp lệ");
        }
    }

    private Long requiredLong(JsonNode b, String k) {
        if (b == null || !b.hasNonNull(k)) throw bad(k + " là bắt buộc");
        return b.get(k).asLong();
    }

    private String text(JsonNode b, String k) {
        return b != null && b.hasNonNull(k) ? b.get(k).asText() : "";
    }

    private Map<String, Object> memberData(RoomTenant m) {
        Map<String, Object> x = new LinkedHashMap<>();
        x.put("id", m.getId());
        x.put("contractId", m.getContractId());
        x.put("roomId", m.getRoomId());
        x.put("tenantId", m.getTenantId());
        x.put("fullName", m.getFullName());
        x.put("status", m.getStatus());
        x.put("plannedMoveInDate", m.getPlannedMoveInDate());
        x.put("moveInDate", m.getMoveInDate());
        x.put("moveOutDate", m.getMoveOutDate());
        x.put("identityNumber", queries.findRoomTenantsForMember(m.getId()));
        x.put("representative", queries.existsContractsForMember(m.getContractId(), m.getId()));
        return x;
    }

    private String joinStatus(OccupantJoinRequest join) {
        if ("APPROVED".equals(join.getStatus())
                && join.getHoldExpiresAt() != null
                && !join.getHoldExpiresAt().isAfter(now())) return "EXPIRED";
        return join.getStatus();
    }

    private Map<String, Object> joinData(OccupantJoinRequest join) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("id", join.getId());
        data.put("contractId", join.getContractId());
        data.put("applicantId", join.getApplicantId());
        data.put("requestedById", join.getRequestedById());
        data.put("status", joinStatus(join));
        data.put("plannedMoveInDate", join.getPlannedMoveInDate());
        data.put("holdExpiresAt", join.getHoldExpiresAt());
        data.put("completedRoomTenantId", join.getCompletedRoomTenantId());
        data.put("representativeConsented", join.getRepresentativeConsentedAt() != null);
        data.put("applicantConsented", join.getApplicantConsentedAt() != null);
        data.put("message", join.getMessage());
        data.put("rejectionReason", join.getRejectionReason());
        data.putAll(queries.findContractsForJoin(join.getApplicantId(), join.getContractId()));
        return data;
    }

    private Map<String, Object> historyData(RepresentativeHistory x) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", x.getId());
        m.put("roomTenantId", x.getRoomTenantId());
        m.put("nameSnapshot", x.getNameSnapshot());
        m.put("eventType", x.getEventType());
        m.put("startedAt", x.getStartedAt());
        m.put("endedAt", x.getEndedAt());
        m.put("reason", x.getReason());
        return m;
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
