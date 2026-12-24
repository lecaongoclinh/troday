package com.troday.api.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.troday.api.dto.OperationContext;
import com.troday.api.entity.*;
import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;
import com.troday.api.repository.*;
import com.troday.api.repository.jdbc.ContractChangeQueries;
import com.troday.api.validation.InputNumbers;

import jakarta.transaction.Transactional;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class ContractChangeService {
    private final ResultPage pages;

    private final ContractChangeQueries queries;
    private final ContractPricing pricing;

    private final DomainPolicy domain;
    private final ObjectMapper mapper;
    private final ContractRepository contracts;
    private final ContractChangeRequestRepository changes;
    private final RoomRepository rooms;

    public ContractChangeService(
            ContractRepository c,
            ContractChangeRequestRepository x,
            RoomRepository rooms,
            ContractChangeQueries queries,
            ContractPricing pricing,
            DomainPolicy domain,
            ResultPage pages,
            ObjectMapper mapper) {
        this.mapper = mapper.copy().configure(SerializationFeature.ORDER_MAP_ENTRIES_BY_KEYS, true);
        contracts = c;
        changes = x;
        this.rooms = rooms;
        this.queries = queries;
        this.pricing = pricing;
        this.domain = domain;
        this.pages = pages;
    }

    public Map<String, Object> list(OperationContext r, Long cid) {
        access(r, cid);
        return pages.apply(
                changes.findByContractIdOrderByIdDesc(cid).stream().map(this::data).toList(), r);
    }

    @Transactional
    public Map<String, ?> create(OperationContext r, Long cid, JsonNode body) {
        Long me = r.actor().requireUserId();
        domain.lockContract(cid);
        Contract contract = access(r, cid);
        if (!domain.representative(cid, me))
            throw forbidden("Chỉ đại diện mới được yêu cầu điều chỉnh");
        if (!"ACTIVE".equals(contract.getStatus()))
            throw conflict("Chỉ hợp đồng đang hiệu lực mới được điều chỉnh");
        String type = text(body, "type");
        if (!Set.of("RENEWAL", "TERMINATION", "TRANSFER").contains(type))
            throw bad("type không hợp lệ");
        Long base = requiredLong(body, "baseRevisionId");
        if (!Objects.equals(contract.getCurrentRevisionId(), base))
            throw conflict("Phiên bản gốc đã thay đổi");
        if (changes.findByContractIdOrderByIdDesc(cid).stream()
                .anyMatch(
                        x ->
                                Set.of("PENDING", "APPROVED_WAITING_CONFIRMATION", "READY_TO_APPLY")
                                        .contains(x.getStatus()))) {
            throw conflict("Đã có yêu cầu điều chỉnh đang mở");
        }
        LocalDate effective = date(body, "effectiveDate");
        checkEffectiveDate(contract, effective);
        String reason = text(body, "reason");
        if (reason.isBlank() || reason.length() > 2000)
            throw bad("Lý do điều chỉnh phải có từ 1 đến 2.000 ký tự");
        ObjectNode proposal = mapper.createObjectNode().put("reason", reason);
        Long target = null;
        if ("RENEWAL".equals(type))
            setRenewalEnd(contract, effective, date(body, "newEndDate"), proposal);
        if ("TRANSFER".equals(type)) {
            target = requiredLong(body, "targetRoomId");
            setTransferTerms(contract, target, effective, body.path("proposal"), proposal, false);
        } else if (body.hasNonNull("targetRoomId")) {
            throw bad("Phòng đích chỉ dùng cho yêu cầu chuyển phòng");
        }

        ContractChangeRequest change = new ContractChangeRequest();
        change.setContractId(cid);
        change.setRequestedById(me);
        change.setRepresentativeRoomTenantId(contract.getRepresentativeRoomTenantId());
        change.setBaseRevisionId(base);
        change.setTargetRoomId(target);
        change.setType(type);
        change.setRequestedEffectiveDate(effective);
        change.setProposalSnapshot(proposal.toString());
        change.setMessage(reason);
        return data(changes.save(change));
    }

    private void checkEffectiveDate(Contract contract, LocalDate effective) {
        if (effective.isBefore(contract.getStartDate()))
            throw bad("Ngày hiệu lực không trước ngày bắt đầu");
    }

    private void setRenewalEnd(
            Contract contract, LocalDate effective, LocalDate end, ObjectNode proposal) {
        if (!end.isAfter(contract.getEndDate()) || end.isBefore(effective)) {
            throw bad("Ngày kết thúc mới phải sau ngày kết thúc cũ và không trước ngày hiệu lực");
        }
        proposal.put("newEndDate", end.toString());
    }

    private void setTransferTerms(
            Contract contract,
            Long target,
            LocalDate effective,
            JsonNode terms,
            ObjectNode proposal,
            boolean sameRoom) {
        String content = terms.has("content") ? text(terms, "content") : text(proposal, "content");
        LocalDate end = terms.has("endDate") ? date(terms, "endDate") : date(proposal, "end_date");
        if (content.isBlank() || end.isBefore(effective))
            throw bad("Chuyển phòng cần điều khoản và ngày kết thúc hợp lệ");
        if (target.equals(contract.getRoomId())
                || !queries.existsRoomsForSetTransferTerms(target, contract.getLandlordId())) {
            throw bad("Chọn phòng đích khác phòng hiện tại và cùng chủ trọ");
        }
        Room room = rooms.findById(target).orElseThrow(() -> notFound("Không tìm thấy phòng đích"));
        String rent =
                sameRoom && !terms.has("rentAmount")
                        ? text(proposal, "rent_amount")
                        : transferAmount(terms, "rentAmount", room.getRentPrice());
        String deposit =
                sameRoom && !terms.has("depositAmount")
                        ? text(proposal, "deposit_amount")
                        : transferAmount(terms, "depositAmount", room.getDepositAmount());
        proposal.put("content", content);
        proposal.put("end_date", end.toString());
        proposal.put("rent_amount", rent);
        proposal.put("deposit_amount", deposit);
    }

    private String transferAmount(JsonNode terms, String field, BigDecimal defaultAmount) {
        try {
            BigDecimal amount =
                    terms.hasNonNull(field)
                            ? InputNumbers.money(terms.get(field), field)
                            : defaultAmount;
            if (amount.signum() >= 0
                    && amount.scale() <= 2
                    && amount.compareTo(new BigDecimal("9999999999999.99")) <= 0)
                return amount.toPlainString();
        } catch (NumberFormatException ignored) {
        }
        throw bad(field + " không hợp lệ");
    }

    public Map<String, Object> detail(OperationContext r, Long id) {
        ContractChangeRequest x = change(id);
        access(r, x.getContractId());
        return pages.apply(data(x), r);
    }

    @Transactional
    public Map<String, ?> decision(OperationContext r, Long id, JsonNode body) {
        Long owner = r.actor().requireUserId();
        ContractChangeRequest change = lockChange(id);
        Contract contract = access(r, change.getContractId());
        if (!Objects.equals(contract.getLandlordId(), owner))
            throw forbidden("Chỉ chủ trọ được duyệt");
        if (!"PENDING".equals(change.getStatus())) throw conflict("Yêu cầu không còn chờ");
        String decision = text(body, "decision");
        if (!Set.of("APPROVE", "REJECT").contains(decision))
            throw bad("decision phải là APPROVE hoặc REJECT");
        LocalDateTime reviewedAt = now();
        if ("REJECT".equals(decision)) {
            String reason = text(body, "reason");
            if (reason.isBlank()) throw bad("reason là bắt buộc");
            change.setReviewedById(owner);
            change.setReviewedAt(reviewedAt);
            change.setStatus("REJECTED");
            change.setRejectionReason(reason);
            return data(changes.save(change));
        }
        if (!"ACTIVE".equals(contract.getStatus())
                || !Objects.equals(contract.getCurrentRevisionId(), change.getBaseRevisionId())
                || !Objects.equals(
                        contract.getRepresentativeRoomTenantId(),
                        change.getRepresentativeRoomTenantId())) {
            throw conflict("Hợp đồng, phiên bản hoặc đại diện đã thay đổi");
        }
        var offered = reviewProposal(change);
        String reviewedHash = text(body, "proposalHash");
        if (!reviewedHash.isEmpty() && !reviewedHash.equals(proposalHash(change, offered))) {
            throw conflict("Phương án đã thay đổi. Hãy mở lại yêu cầu trước khi duyệt");
        }
        if (body.has("amendment")) {
            JsonNode amendment = body.get("amendment");
            if (!amendment.isObject()) throw bad("Phương án chỉnh sửa phải là một đối tượng");
            if (reviewedHash.isEmpty()) throw bad("Cần mở đúng đề nghị trước khi chỉnh phương án");
            amendProposal(contract, change, amendment);
        }
        ObjectNode proposal = snapshot(change);
        if ("RENEWAL".equals(change.getType())) {
            Long version = queries.findContractRevisionsForDecision(contract.getId());
            LocalDate end = date(proposal, "newEndDate");
            if (change.getRequestedEffectiveDate().isAfter(contract.getEndDate().plusDays(1)))
                throw bad("Ngày hiệu lực không được để trống thời gian giữa hai kỳ thuê");
            for (String field : List.of("rent_amount", "deposit_amount", "serviceTerms", "priceFrom"))
                proposal.set(field, offered.get(field));
            change.setProposedRevisionId(
                    queries.insertContractRevisionsForDecision(
                            version, owner, end, change, contract,
                            new BigDecimal(proposal.get("rent_amount").asText()),
                            proposal.get("serviceTerms").toString()));
        } else if ("TRANSFER".equals(change.getType())) {
            proposal.set("serviceTerms", Objects.equals(change.getTargetRoomId(), offered.path("targetRoomId").asLong())
                    ? offered.get("serviceTerms") : offeredServices(change.getTargetRoomId()));
        }
        change.setProposalSnapshot(proposal.toString());
        change.setReviewedById(owner);
        change.setReviewedAt(reviewedAt);
        change.setTenantConfirmedById(null);
        change.setTenantConfirmedAt(null);
        change.setStatus("APPROVED_WAITING_CONFIRMATION");
        change.setExpiresAt(reviewedAt.plusDays(2));
        return data(changes.save(change));
    }

    private void amendProposal(
            Contract contract, ContractChangeRequest change, JsonNode amendment) {
        LocalDate effective =
                amendment.has("effectiveDate")
                        ? date(amendment, "effectiveDate")
                        : change.getRequestedEffectiveDate();
        checkEffectiveDate(contract, effective);
        ObjectNode original = snapshot(change);
        ObjectNode edited = original.deepCopy();
        Long target = change.getTargetRoomId();
        switch (change.getType()) {
            case "RENEWAL" ->
                    setRenewalEnd(
                            contract,
                            effective,
                            amendment.has("newEndDate")
                                    ? date(amendment, "newEndDate")
                                    : date(original, "newEndDate"),
                            edited);
            case "TRANSFER" -> {
                if (amendment.has("targetRoomId")) target = requiredLong(amendment, "targetRoomId");
                JsonNode terms = amendment.path("proposal");
                if (amendment.has("proposal") && !terms.isObject())
                    throw bad("Điều khoản chuyển phòng không hợp lệ");
                setTransferTerms(
                        contract,
                        target,
                        effective,
                        terms,
                        edited,
                        Objects.equals(target, change.getTargetRoomId()));
            }
        }
        if (!effective.equals(change.getRequestedEffectiveDate())
                || !Objects.equals(target, change.getTargetRoomId())
                || !edited.equals(original)) {
            original.put("effectiveDate", change.getRequestedEffectiveDate().toString());
            if (change.getTargetRoomId() != null)
                original.put("targetRoomId", change.getTargetRoomId());
            edited.set("originalRequest", original);
            change.setRequestedEffectiveDate(effective);
            change.setTargetRoomId(target);
            change.setProposalSnapshot(edited.toString());
        }
    }

    private ContractChangeRequest lockChange(Long id) {
        Long contractId = change(id).getContractId();
        domain.lockContract(contractId);
        ContractChangeRequest current = domain.current(ContractChangeRequest.class, id);
        if (current == null) throw notFound("Không tìm thấy yêu cầu điều chỉnh");
        return current;
    }

    private LocalDateTime now() {
        return LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS);
    }

    @Transactional
    public Map<String, ?> confirm(OperationContext r, Long id, JsonNode body) {
        Long me = r.actor().requireUserId();
        ContractChangeRequest change = lockChange(id);
        Contract contract = access(r, change.getContractId());
        if (!domain.representative(contract.getId(), me))
            throw forbidden("Chỉ đại diện mới được xác nhận");
        boolean earlyConsent = hasEarlyConsent(change);
        if (!"APPROVED_WAITING_CONFIRMATION".equals(change.getStatus()) && !earlyConsent) {
            throw conflict("Yêu cầu không ở trạng thái chờ xác nhận phương án");
        }
        LocalDateTime confirmedAt = now();
        if (change.getExpiresAt() != null && !change.getExpiresAt().isAfter(confirmedAt)) {
            throw conflict("Phương án đã hết hạn");
        }
        if (!"ACTIVE".equals(contract.getStatus())
                || !Objects.equals(contract.getCurrentRevisionId(), change.getBaseRevisionId())
                || !Objects.equals(
                        contract.getRepresentativeRoomTenantId(),
                        change.getRepresentativeRoomTenantId())) {
            throw conflict("Hợp đồng, phiên bản hoặc đại diện đã thay đổi");
        }
        requirePriceAgreement(change);
        if (!text(body, "proposalHash").equals(proposalHash(change, snapshot(change)))) {
            throw conflict("Phương án đã thay đổi. Hãy mở lại trước khi xác nhận");
        }
        if ("RENEWAL".equals(change.getType())) {
            if (!requiredLong(body, "proposedRevisionId").equals(change.getProposedRevisionId())) {
                throw conflict("Phiên bản đề xuất đã thay đổi");
            }
            int updated =
                    queries.updateContractRevisionsForConfirm(
                            me,
                            confirmedAt,
                            change.getProposedRevisionId(),
                            contract.getId(),
                            earlyConsent ? "CONFIRMED" : "PENDING_CONFIRMATION");
            if (updated != 1) throw conflict("Phiên bản đề xuất không còn khả dụng");
        }
        change.setStatus("READY_TO_APPLY");
        change.setTenantConfirmedById(me);
        change.setTenantConfirmedAt(confirmedAt);
        return data(changes.save(change));
    }

    @Transactional
    public Map<String, ?> cancel(OperationContext r, Long id, JsonNode b) {
        Long me = r.actor().requireUserId();
        ContractChangeRequest x = lockChange(id);
        if (!Objects.equals(x.getRequestedById(), me))
            throw forbidden("Chỉ người yêu cầu mới được hủy");
        if (!Set.of("PENDING", "APPROVED_WAITING_CONFIRMATION", "READY_TO_APPLY")
                .contains(x.getStatus())) throw conflict("Yêu cầu không thể hủy");
        x.setStatus("CANCELLED");
        x.setCancelledById(me);
        x.setCancelledAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
        x.setCancellationReason(text(b, "reason"));
        return data(changes.save(x));
    }

    public Map<String, ?> apply(OperationContext r, Long id) {
        ContractChangeRequest change = change(id);
        Contract contract = access(r, change.getContractId());
        Long owner = r.actor().requireUserId();
        if (!Objects.equals(contract.getLandlordId(), owner))
            throw forbidden("Chỉ chủ trọ được áp dụng");
        if (hasEarlyConsent(change))
            throw conflict("Người thuê cần xác nhận lại phương án trước khi áp dụng");
        requirePriceAgreement(change);
        queries.applyContractChange(id, owner);
        return data(change(id));
    }

    public Map<String, Object> transferOptions(OperationContext r, Long cid) {
        Contract c = access(r, cid);
        var options = queries.countRoomTenantsForTransferOptions(
                cid, c.getLandlordId(), c.getRoomId(), cid);
        for (var room : options) {
            room.put("serviceTerms", pricing.offer(((Number) room.get("roomId")).longValue()));
        }
        return pages.apply(options, r);
    }

    private boolean hasEarlyConsent(ContractChangeRequest change) {
        return "READY_TO_APPLY".equals(change.getStatus())
                && change.getTenantConfirmedAt() != null
                && change.getReviewedAt() != null
                && change.getTenantConfirmedAt().isBefore(change.getReviewedAt());
    }

    private ObjectNode snapshot(ContractChangeRequest change) {
        try {
            if (mapper.readTree(change.getProposalSnapshot()) instanceof ObjectNode object)
                return object;
        } catch (JsonProcessingException ignored) {
        }
        throw bad("Phương án không hợp lệ");
    }

    private void requirePriceAgreement(ContractChangeRequest change) {
        if (!"TERMINATION".equals(change.getType()) && !snapshot(change).path("serviceTerms").isArray())
            throw conflict("Phương án thiếu bảng giá. Cần gửi lại để hai bên xác nhận.");
    }

    private JsonNode offeredServices(Long roomId) {
        var terms = mapper.createArrayNode();
        for (var service : pricing.offer(roomId)) {
            ObjectNode item = mapper.valueToTree(service);
            item.put("unitPrice", service.unitPrice().toPlainString());
            terms.add(item);
        }
        return terms;
    }

    private ObjectNode reviewProposal(ContractChangeRequest change) {
        var proposal = snapshot(change);
        if (!"PENDING".equals(change.getStatus())) return proposal;
        if ("RENEWAL".equals(change.getType())) {
            Contract contract = contracts.findById(change.getContractId()).orElseThrow();
            Room room = rooms.findById(contract.getRoomId()).orElseThrow();
            proposal.put("rent_amount", room.getRentPrice().toPlainString());
            proposal.put("deposit_amount", contract.getDepositAmount().toPlainString());
            proposal.put("priceFrom", contract.getEndDate().plusDays(1).toString());
            proposal.set("serviceTerms", offeredServices(room.getId()));
        } else if ("TRANSFER".equals(change.getType())) {
            proposal.put("targetRoomId", change.getTargetRoomId());
            proposal.set("serviceTerms", offeredServices(change.getTargetRoomId()));
        }
        return proposal;
    }

    private String proposalHash(ContractChangeRequest change, ObjectNode proposal) {
        try {
            var terms =
                    mapper.convertValue(
                            proposal, new TypeReference<Map<String, Object>>() {});
            String value =
                    mapper.writeValueAsString(terms)
                            + ":"
                            + change.getBaseRevisionId()
                            + ":"
                            + change.getRepresentativeRoomTenantId()
                            + ":"
                            + change.getRequestedEffectiveDate()
                            + ":"
                            + change.getTargetRoomId()
                            + ":"
                            + change.getProposedRevisionId()
                            + ":"
                            + change.getReviewedAt();
            return HexFormat.of()
                    .formatHex(
                            MessageDigest.getInstance("SHA-256")
                                    .digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (JsonProcessingException | NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }

    private Contract access(OperationContext r, Long id) {
        Long me = r.actor().requireUserId();
        Contract c = contracts.findById(id).orElseThrow(() -> notFound("Không tìm thấy hợp đồng"));
        if (!domain.contractReader(id, me)) throw forbidden("Không có quyền với hợp đồng");
        return c;
    }

    private ContractChangeRequest change(Long id) {
        return changes.findById(id)
                .orElseThrow(() -> notFound("Không tìm thấy yêu cầu điều chỉnh"));
    }

    private LocalDate date(JsonNode b, String k) {
        try {
            return LocalDate.parse(text(b, k));
        } catch (Exception e) {
            throw bad(k + " không hợp lệ");
        }
    }

    private String text(JsonNode b, String k) {
        return b != null && b.hasNonNull(k) ? b.get(k).asText() : "";
    }

    private Long requiredLong(JsonNode body, String field) {
        if (body == null || !body.hasNonNull(field)) throw bad(field + " là bắt buộc");
        try {
            long value = Long.parseLong(text(body, field));
            if (value > 0) return value;
        } catch (NumberFormatException ignored) {
        }
        throw bad(field + " không hợp lệ");
    }

    private Map<String, Object> data(ContractChangeRequest change) {
        boolean earlyConsent = hasEarlyConsent(change);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", change.getId());
        result.put("contractId", change.getContractId());
        result.put("type", change.getType());
        result.put("status", earlyConsent ? "APPROVED_WAITING_CONFIRMATION" : change.getStatus());
        result.put("requestedById", change.getRequestedById());
        result.put("baseRevisionId", change.getBaseRevisionId());
        result.put("targetRoomId", change.getTargetRoomId());
        result.put("resultContractId", change.getResultContractId());
        result.put("requestedEffectiveDate", change.getRequestedEffectiveDate());
        result.put("expiresAt", change.getExpiresAt());
        result.put("tenantConfirmedAt", earlyConsent ? null : change.getTenantConfirmedAt());
        ObjectNode proposal = reviewProposal(change);
        result.put("proposalSnapshot", proposal.toString());
        result.put("proposalHash", proposalHash(change, proposal));
        result.put("proposedRevisionId", change.getProposedRevisionId());
        result.put("rejectionReason", change.getRejectionReason());
        return result;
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
