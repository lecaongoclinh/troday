package com.troday.api.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.troday.api.dto.OperationContext;
import com.troday.api.entity.*;
import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;
import com.troday.api.repository.*;
import com.troday.api.repository.jdbc.ContractQueries;
import com.troday.api.repository.jdbc.ContractPricingQueries.RatePeriod;
import com.troday.api.support.JsonCodec;
import com.troday.api.validation.InputNumbers;

import jakarta.transaction.Transactional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class ContractService {
    private final ObjectMapper mapper;
    private final ResultPage pages;

    private final JsonCodec json;
    private final ContractQueries queries;
    private final ContractPricing pricing;

    private final DomainPolicy domain;

    @Value("${troday.contracts.paper-import-users:}")
    private String paperImportUsers;

    private final ContractRepository contracts;
    private final ContractRevisionRepository revisions;
    private final RoomTenantRepository members;
    private final RoomRepository rooms;
    private final RentalHouseRepository houses;
    private final ViewingRepository viewings;

    public ContractService(
            ContractRepository c,
            ContractRevisionRepository r,
            RoomTenantRepository m,
            RoomRepository rooms,
            RentalHouseRepository h,
            ViewingRepository v,
            JsonCodec json,
            ContractQueries queries,
            ContractPricing pricing,
            DomainPolicy domain,
            ResultPage pages,
            ObjectMapper mapper) {
        this.mapper = mapper;
        contracts = c;
        revisions = r;
        members = m;
        this.rooms = rooms;
        houses = h;
        viewings = v;
        this.json = json;
        this.queries = queries;
        this.pricing = pricing;
        this.domain = domain;
        this.pages = pages;
    }

    public Map<String, Object> list(OperationContext r) {
        Long me = r.actor().requireUserId();
        var page = queries.findContractsPageForList(List.of(me, me), r);
        var displayInfo = queries.displayInfoForContracts(page.items());
        return pages.apply(
                page.map(id -> contractData(contracts.findById(id).orElseThrow(), displayInfo.get(id)))
                        .asMap(),
                r);
    }

    public Map<String, Object> detail(OperationContext r, Long id) {
        return pages.apply(contractData(access(r, id)), r);
    }

    public Map<String, ?> create(OperationContext r, JsonNode b) {
        Long owner = r.actor().requireUserId();
        ArrayNode extra = mapper.createArrayNode();
        if (b.has("extraMembers")) {
            if (!b.get("extraMembers").isArray()) throw bad("extraMembers phải là danh sách");
            for (JsonNode member : b.get("extraMembers")) {
                var n = extra.addObject();
                n.put("full_name", text(member, "fullName"));
                if (member.hasNonNull("tenantId"))
                    n.put("tenant_id", requiredLong(member, "tenantId"));
                if (member.hasNonNull("identityNumber"))
                    n.put("identity_number", text(member, "identityNumber"));
                if (member.hasNonNull("dateOfBirth"))
                    n.put("date_of_birth", text(member, "dateOfBirth"));
            }
        }
        Long templateId = b.hasNonNull("templateId") ? requiredLong(b, "templateId") : null;
        if (templateId != null && !queries.existsContractTemplatesForCreate(templateId))
            throw bad("Mẫu hợp đồng không còn khả dụng");
        Long id =
                queries.createRentalContract(
                        requiredLong(b, "viewingId"),
                        owner,
                        text(b, "contractNumber"),
                        date(b, "startDate"),
                        date(b, "endDate"),
                        decimal(b, "rentAmount", BigDecimal.ZERO),
                        decimal(b, "depositAmount", BigDecimal.ZERO),
                        text(b, "content"),
                        templateId,
                        extra.toString());
        return contractData(contracts.findById(id).orElseThrow());
    }

    public Map<String, Object> contractImpact(OperationContext r, Long viewingId) {
        Long me = r.actor().requireUserId();
        Viewing v =
                viewings.findById(viewingId).orElseThrow(() -> notFound("Không tìm thấy lịch xem"));
        if (!v.getCreatedById().equals(me)) throw forbidden("Không có quyền");
        if ("COMPLETED".equals(v.getStatus()) && "AGREED".equals(v.getRentalDecision())) {
            // The preview has no dates yet. Creation checks all members and dates under lock.
            queries.checkContractTenants(json.write(List.of(v.getTenantId())), null, null, null);
        }
        Room room = rooms.findById(v.getRoomId()).orElseThrow(() -> notFound("Không tìm thấy phòng"));
        return pages.apply(
                Map.of(
                        "rentAmount",
                        room.getRentPrice(),
                        "serviceTerms",
                        pricing.offer(v.getRoomId()),
                        "futureViewingsCount",
                        queries.countRoomViewingRequestsForContractImpact(v.getRoomId()),
                        "pendingProposalsCount",
                        queries.countRoomViewingProposalsForContractImpact(v.getRoomId()),
                        "expiredProposalsCount",
                        queries.countRoomViewingProposalsForContractImpact2(v.getRoomId()),
                        "asOf",
                        LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS)),
                r);
    }

    public Map<String, Object> revisionList(OperationContext r, Long id) {
        access(r, id);
        return pages.apply(
                revisions.findByContractIdOrderByRevisionNumberDesc(id).stream()
                        .map(this::revisionData)
                        .toList(),
                r);
    }

    @Transactional
    public Map<String, ?> revisionRequest(OperationContext r, Long id, JsonNode b) {
        Long me = r.actor().requireUserId();
        domain.lockContract(id);
        Contract c = access(r, id);
        if (!domain.representative(id, me))
            throw forbidden("Chỉ đại diện hiện tại được yêu cầu sửa");
        if (!"PENDING_CONFIRMATION".equals(c.getStatus()))
            throw conflict("Hợp đồng không chờ xác nhận");
        ContractRevision old = currentRevision(c);
        if (b.hasNonNull("revisionId")
                && !Objects.equals(requiredLong(b, "revisionId"), old.getId()))
            throw conflict("Revision đã thay đổi");
        old.setStatus("CANCELLED");
        revisions.saveAndFlush(old);
        ContractRevision n = new ContractRevision();
        copyRevision(old, n);
        if (n.getServiceTermsSnapshot() == null)
            n.setServiceTermsSnapshot(json.write(pricing.offer(c.getRoomId())));
        n.setRevisionNumber(old.getRevisionNumber() + 1);
        n.setStatus("DRAFT");
        n.setCreatedById(me);
        n.setTenantFeedback(text(b, "reason"));
        n = revisions.saveAndFlush(n);
        c.setCurrentRevisionId(n.getId());
        c.setStatus("DRAFT");
        contracts.saveAndFlush(c);
        return revisionData(n);
    }

    @Transactional
    public Map<String, ?> patchRevision(OperationContext r, Long cid, Long rid, JsonNode b) {
        Long owner = r.actor().requireUserId();
        domain.lockContract(cid);
        Contract c = access(r, cid);
        if (!c.getLandlordId().equals(owner)) throw forbidden("Chỉ chủ trọ được sửa bản nháp");
        ContractRevision n =
                revisions
                        .findById(rid)
                        .filter(x -> x.getContractId().equals(cid))
                        .orElseThrow(() -> notFound("Không tìm thấy revision"));
        if (!"DRAFT".equals(n.getStatus())) throw conflict("Revision không còn là bản nháp");
        if (b.hasNonNull("startDate")) {
            n.setStartDate(date(b, "startDate"));
            n.setEffectiveFrom(n.getStartDate());
        }
        if (n.getServiceTermsSnapshot() == null)
            n.setServiceTermsSnapshot(json.write(pricing.offer(c.getRoomId())));
        if (b.hasNonNull("endDate")) n.setEndDate(date(b, "endDate"));
        if (b.hasNonNull("rentAmount")) {
            BigDecimal rent = decimal(b, "rentAmount", BigDecimal.ZERO);
            requireRoomRent(c, rent);
            n.setRentAmount(rent);
        }
        if (b.hasNonNull("depositAmount"))
            n.setDepositAmount(decimal(b, "depositAmount", BigDecimal.ZERO));
        if (b.hasNonNull("content")) n.setContent(text(b, "content"));
        return revisionData(revisions.save(n));
    }

    private void requireRoomRent(Contract contract, BigDecimal rent) {
        if (!"NEW_RENTAL".equals(contract.getSource())) return;
        Room room = rooms.findById(contract.getRoomId()).orElseThrow(() -> notFound("Không tìm thấy phòng"));
        if (room.getRentPrice().compareTo(rent) != 0)
            throw conflict("Tiền thuê phải bằng giá hiện tại của phòng. Vui lòng tải lại thông tin phòng.");
    }

    @Transactional
    public Map<String, ?> submitRevision(OperationContext r, Long cid, Long rid) {
        Long owner = r.actor().requireUserId();
        domain.lockContract(cid);
        Contract c = access(r, cid);
        if (!c.getLandlordId().equals(owner)) throw forbidden("Chỉ chủ trọ được gửi revision");
        ContractRevision n =
                revisions
                        .findById(rid)
                        .filter(x -> x.getContractId().equals(cid))
                        .orElseThrow(() -> notFound("Không tìm thấy revision"));
        if (!"DRAFT".equals(n.getStatus())) throw conflict("Revision không còn là bản nháp");
        requireRoomRent(c, n.getRentAmount());
        queries.checkContractTenants(null, n.getStartDate(), n.getEndDate(), cid);
        pricing.signedTerms(c.getRoomId(), n.getServiceTermsSnapshot());
        n.setStatus("PENDING_CONFIRMATION");
        n.setLandlordConfirmedById(owner);
        n.setLandlordConfirmedAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
        n.setSentAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
        c.setCurrentRevisionId(n.getId());
        c.setRentAmount(n.getRentAmount());
        c.setDepositAmount(n.getDepositAmount());
        c.setStartDate(n.getStartDate());
        c.setEndDate(n.getEndDate());
        c.setStatus("PENDING_CONFIRMATION");
        revisions.saveAndFlush(n);
        contracts.saveAndFlush(c);
        return revisionData(n);
    }

    @Transactional
    public Map<String, ?> confirm(OperationContext r, Long id, JsonNode b) {
        Long me = r.actor().requireUserId();
        domain.lockContract(id);
        Contract c = access(r, id);
        if (!domain.representative(id, me)) throw forbidden("Chỉ đại diện hiện tại được xác nhận");
        if (!Objects.equals(requiredLong(b, "revisionId"), c.getCurrentRevisionId()))
            throw conflict("Revision đã thay đổi");
        ContractRevision n = currentRevision(c);
        if (!"PENDING_CONFIRMATION".equals(c.getStatus())
                || !"PENDING_CONFIRMATION".equals(n.getStatus()))
            throw conflict("Hợp đồng không chờ xác nhận");
        queries.checkContractTenants(null, n.getStartDate(), n.getEndDate(), id);
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS);
        pricing.signedTerms(c.getRoomId(), n.getServiceTermsSnapshot());
        n.setTenantConfirmedById(me);
        n.setTenantConfirmedAt(now);
        n.setStatus("CONFIRMED");
        n.setAppliedAt(now);
        revisions.saveAndFlush(n);
        c.setStatus("CONFIRMED");
        contracts.saveAndFlush(c);
        return contractData(c);
    }

    public Map<String, ?> moveIn(OperationContext r, Long id, JsonNode b) {
        access(r, id);
        if (b == null || !b.path("memberIds").isArray() || b.path("memberIds").isEmpty())
            throw bad("Cần chọn memberIds thực tế vào ở");
        ArrayNode ids = mapper.createArrayNode();
        for (JsonNode value : b.get("memberIds")) {
            if (!value.asText().matches("[1-9][0-9]{0,18}")) throw bad("memberIds không hợp lệ");
            ids.add(InputNumbers.id(value, "memberIds"));
        }
        queries.confirmMoveIn(id, ids.toString(), date(b, "moveInDate"), r.actor().requireUserId());
        return contractData(contracts.findById(id).orElseThrow());
    }

    public Map<String, ?> cancel(OperationContext r, Long id, JsonNode b) {
        access(r, id);
        if (text(b, "reason").isBlank()) throw bad("Cần lý do hủy hợp đồng");
        queries.cancelContract(id, r.actor().requireUserId(), text(b, "reason"));
        return contractData(contracts.findById(id).orElseThrow());
    }

    public Map<String, ?> cancelMember(OperationContext r, Long cid, Long mid, JsonNode b) {
        access(r, cid);
        queries.cancelPlannedMember(cid, mid, r.actor().requireUserId(), text(b, "reason"));
        return memberData(members.findById(mid).orElseThrow());
    }

    @Transactional
    public Map<String, ?> importPaper(OperationContext r, JsonNode b) {
        Long owner = r.actor().requireUserId();
        if (Arrays.stream(paperImportUsers.split(","))
                .map(String::trim)
                .noneMatch(value -> value.equals(String.valueOf(owner))))
            throw forbidden("Tài khoản chưa được cấp quyền nhập hợp đồng giấy");
        Long rid = requiredLong(b, "roomId"), file = requiredLong(b, "paperDocumentFileId");
        domain.activeFile(file, owner, "CONTRACT");
        queries.lockRoomsForImportPaper(rid);
        Room room = rooms.findById(rid).orElseThrow(() -> notFound("Không tìm thấy phòng"));
        RentalHouse h = houses.findById(room.getHouseId()).orElseThrow();
        if (!owner.equals(h.getLandlordId())) throw forbidden("Không sở hữu phòng");
        if (!b.path("members").isArray() || b.path("members").isEmpty())
            throw bad("Cần danh sách thành viên và đại diện của hợp đồng giấy");
        if (text(b, "content").isBlank()) throw bad("Cần snapshot nội dung đã ký");
        Contract c = new Contract();
        c.setContractNumber(text(b, "contractNumber"));
        c.setRoomId(rid);
        c.setHouseId(h.getId());
        c.setLandlordId(owner);
        c.setSource("PAPER_IMPORT");
        c.setPaperDocumentFileId(file);
        c.setStartDate(date(b, "startDate"));
        c.setEndDate(date(b, "endDate"));
        c.setRentAmount(decimal(b, "rentAmount", BigDecimal.ZERO));
        c.setDepositAmount(decimal(b, "depositAmount", BigDecimal.ZERO));
        c.setStatus("DRAFT");
        List<Long> tenantIds = new ArrayList<>();
        for (JsonNode member : b.get("members")) {
            if (member.hasNonNull("tenantId")) tenantIds.add(requiredLong(member, "tenantId"));
        }
        queries.checkContractTenants(json.write(tenantIds), c.getStartDate(), c.getEndDate(), null);
        c = contracts.saveAndFlush(c);
        List<RoomTenant> imported = new ArrayList<>();
        List<Map<String, Object>> snapshots = new ArrayList<>();
        Long representative = null;
        Map<Long, LocalDate> arrivals = new LinkedHashMap<>();
        for (JsonNode n : b.path("members")) {
            RoomTenant m = new RoomTenant();
            m.setContractId(c.getId());
            m.setRoomId(rid);
            m.setFullName(text(n, "fullName"));
            m.setTenantId(n.hasNonNull("tenantId") ? requiredLong(n, "tenantId") : null);
            m.setStatus("PLANNED");
            m.setIntakeSource("PAPER_IMPORT");
            m.setPlannedMoveInDate(
                    n.hasNonNull("moveInDate") ? date(n, "moveInDate") : c.getStartDate());
            if (m.getFullName().isBlank()) throw bad("Thành viên cần họ tên");
            m = members.saveAndFlush(m);
            imported.add(m);
            snapshots.add(memberData(m));
            if (n.path("representative").asBoolean()) {
                if (representative != null || m.getTenantId() == null)
                    throw bad("Cần đúng một đại diện có tài khoản");
                representative = m.getId();
            }
            if (n.hasNonNull("moveInDate")) arrivals.put(m.getId(), date(n, "moveInDate"));
        }
        if (representative == null) throw bad("Cần chọn đại diện");
        ContractRevision rev = newRevision(c, b, representative, 1);
        rev.setKind("PAPER_IMPORT");
        rev.setStatus("IMPORTED");
        rev.setDocumentFileId(file);
        rev.setMembersSnapshot(json.write(snapshots));
        rev.setServiceTermsSnapshot(json.write(pricing.paperTerms(rid, b.get("serviceTerms"))));
        rev = revisions.saveAndFlush(rev);
        queries.updateContractRevisionsForImportPaper(file, rev.getId());
        c.setRepresentativeRoomTenantId(representative);
        c.setCurrentRevisionId(rev.getId());
        c.setStatus("CONFIRMED");
        contracts.saveAndFlush(c);
        if (!arrivals.isEmpty()) {
            if (!arrivals.containsKey(representative))
                throw bad("Đại diện phải vào ở trước khi nhập người đã đến");
            for (var arrival : arrivals.entrySet())
                queries.updateRoomTenantsForImportPaper(
                        arrival.getValue(), owner, arrival.getKey());
            queries.updateContractsForImportPaper(c.getId());
        }
        queries.updateRoomsForImportPaper(arrivals.isEmpty() ? "RESERVED" : "OCCUPIED", rid);
        return Map.of(
                "contractId",
                c.getId(),
                "id",
                c.getId(),
                "source",
                "PAPER_IMPORT",
                "warnings",
                List.of());
    }

    private Contract access(OperationContext r, Long id) {
        Long me = r.actor().requireUserId();
        Contract c = contracts.findById(id).orElseThrow(() -> notFound("Không tìm thấy hợp đồng"));
        if (!domain.contractReader(id, me)) throw forbidden("Không có quyền với hợp đồng");
        return c;
    }

    private ContractRevision currentRevision(Contract c) {
        if (c.getCurrentRevisionId() == null) throw conflict("Hợp đồng chưa có revision");
        return revisions
                .findById(c.getCurrentRevisionId())
                .orElseThrow(() -> notFound("Không tìm thấy revision hiện hành"));
    }

    private ContractRevision newRevision(Contract c, JsonNode b, Long member, int number) {
        ContractRevision n = new ContractRevision();
        n.setContractId(c.getId());
        n.setRevisionNumber(number);
        n.setCreatedById(c.getLandlordId());
        n.setKind("INITIAL");
        n.setStartDate(c.getStartDate());
        n.setEndDate(c.getEndDate());
        n.setEffectiveFrom(c.getStartDate());
        n.setRentAmount(c.getRentAmount());
        n.setDepositAmount(c.getDepositAmount());
        n.setContent(text(b, "content"));
        n.setMembersSnapshot("[{\"roomTenantId\":" + member + "}]");
        n.setRepresentativeRoomTenantId(member);
        return n;
    }

    private void copyRevision(ContractRevision o, ContractRevision n) {
        n.setContractId(o.getContractId());
        n.setCreatedById(o.getCreatedById());
        n.setKind(o.getKind());
        n.setStartDate(o.getStartDate());
        n.setEndDate(o.getEndDate());
        n.setEffectiveFrom(o.getEffectiveFrom());
        n.setRentAmount(o.getRentAmount());
        n.setDepositAmount(o.getDepositAmount());
        n.setContent(o.getContent());
        n.setMembersSnapshot(o.getMembersSnapshot());
        n.setServiceTermsSnapshot(o.getServiceTermsSnapshot());
        n.setRepresentativeRoomTenantId(o.getRepresentativeRoomTenantId());
        n.setTemplateId(o.getTemplateId());
    }

    private Map<String, Object> contractData(Contract c) {
        var info = queries.displayInfoForContracts(List.of(c.getId())).get(c.getId());
        return contractData(c, info);
    }

    private Map<String, Object> contractData(Contract c, ContractQueries.DisplayInfo info) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", c.getId());
        m.put("contractNumber", c.getContractNumber());
        m.put("roomId", c.getRoomId());
        m.put("houseId", c.getHouseId());
        if (info != null) {
            m.put("houseName", info.houseName());
            m.put("roomCode", info.roomCode());
            m.put("houseAddress", info.houseAddress());
            if (info.landlordName() != null && !info.landlordName().isBlank()) {
                m.put("landlordSummary",
                        Map.of("id", c.getLandlordId(), "fullName", info.landlordName().strip()));
            }
        }
        m.put("landlordId", c.getLandlordId());
        m.put("viewingId", c.getViewingId());
        m.put("viewingTenantId", c.getViewingTenantId());
        m.put("status", c.getStatus());
        m.put("source", c.getSource());
        m.put("activatedAt", queries.findContractsForContract(c.getId()));
        m.put("closedAt", queries.findContractsForContract2(c.getId()));
        m.put("startDate", c.getStartDate());
        m.put("endDate", c.getEndDate());
        m.put("rentAmount", c.getRentAmount());
        m.put("depositAmount", c.getDepositAmount());
        m.put("currentRevisionId", c.getCurrentRevisionId());
        if (c.getCurrentRevisionId() != null) {
            Optional<RatePeriod> active = "ACTIVE".equals(c.getStatus())
                    ? pricing.current(c.getId()) : Optional.empty();
            if (active.isPresent()) {
                var rates = active.get();
                m.put("rentAmount", rates.rent());
                m.put("priceRevisionId", rates.revisionId());
                m.put("priceFrom", rates.from());
                m.put("serviceTerms", displayTerms(rates.services()));
            } else {
                m.put("serviceTerms", displayTerms(currentRevision(c).getServiceTermsSnapshot()));
            }
        }
        m.put("representativeRoomTenantId", c.getRepresentativeRoomTenantId());
        m.put(
                "representativeTenantId",
                members.findById(
                                c.getRepresentativeRoomTenantId() == null
                                        ? -1L
                                        : c.getRepresentativeRoomTenantId())
                        .map(RoomTenant::getTenantId)
                        .orElse(null));
        m.put(
                "members",
                members.findAll().stream()
                        .filter(x -> c.getId().equals(x.getContractId()))
                        .map(this::memberData)
                        .toList());
        return m;
    }

    private JsonNode displayTerms(String snapshot) {
        if (snapshot == null) return null;
        try {
            return mapper.readTree(snapshot);
        } catch (JsonProcessingException ex) {
            throw conflict("Không đọc được bảng giá dịch vụ của hợp đồng");
        }
    }

    private Map<String, Object> revisionData(ContractRevision n) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", n.getId());
        m.put("contractId", n.getContractId());
        m.put("revisionNumber", n.getRevisionNumber());
        m.put("kind", n.getKind());
        m.put("status", n.getStatus());
        m.put("startDate", n.getStartDate());
        m.put("endDate", n.getEndDate());
        m.put("rentAmount", n.getRentAmount());
        m.put("depositAmount", n.getDepositAmount());
        m.put("content", n.getContent());
        m.put("serviceTerms", displayTerms(n.getServiceTermsSnapshot()));
        m.put("tenantConfirmedAt", n.getTenantConfirmedAt());
        m.put("tenantFeedback", n.getTenantFeedback());
        m.put("membersSnapshot", n.getMembersSnapshot());
        m.put("templateId", n.getTemplateId());
        if (n.getTemplateId() != null)
            m.putAll(queries.findContractTemplatesForRevision(n.getTemplateId()));
        m.put("documentFileId", n.getDocumentFileId());
        m.put("effectiveFrom", n.getEffectiveFrom());
        m.put("appliedAt", n.getAppliedAt());
        return m;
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
        return x;
    }

    private LocalDate date(JsonNode b, String k) {
        try {
            return LocalDate.parse(text(b, k));
        } catch (Exception e) {
            throw bad(k + " không hợp lệ");
        }
    }

    private BigDecimal decimal(JsonNode b, String k, BigDecimal d) {
        if (!b.hasNonNull(k)) return d;
        return InputNumbers.money(b.get(k), k);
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
