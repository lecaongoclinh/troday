package com.troday.api.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;
import com.troday.api.repository.jdbc.ContractPricingQueries;
import com.troday.api.repository.jdbc.ContractPricingQueries.ServiceTerm;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;

@Service
public class ContractPricing {
    private final ContractPricingQueries queries;
    private final ObjectMapper mapper;

    public ContractPricing(ContractPricingQueries queries, ObjectMapper mapper) {
        this.queries = queries;
        this.mapper = mapper;
    }

    public record Rates(long revisionId, BigDecimal rent, List<ServiceTerm> services) {}

    public List<ServiceTerm> offer(Long roomId) {
        return queries.offeredServices(roomId);
    }

    public List<ServiceTerm> paperTerms(Long roomId, JsonNode terms) {
        if (terms == null && offer(roomId).isEmpty()) return List.of();
        return validate(roomId, terms, Failure.INVALID_INPUT);
    }

    public List<ServiceTerm> signedTerms(Long roomId, String snapshot) {
        if (snapshot == null)
            throw conflict("Hợp đồng thiếu bảng giá dịch vụ. Cần đối chiếu bản đã ký trước khi tính tiền.");
        try {
            return validate(roomId, mapper.readTree(snapshot), Failure.CONFLICT);
        } catch (JsonProcessingException ex) {
            throw conflict("Không đọc được bảng giá dịch vụ của hợp đồng");
        }
    }

    private List<ServiceTerm> validate(Long roomId, JsonNode terms, Failure failure) {
        if (terms == null || !terms.isArray())
            throw new DomainException(failure, "Cần bảng giá dịch vụ đã thỏa thuận trong hợp đồng");
        if (terms.isEmpty()) return List.of();
        Map<Long, Long> identities = queries.serviceIdentities(roomId);
        List<ServiceTerm> result = new ArrayList<>();
        Set<Long> seen = new HashSet<>();
        for (JsonNode term : terms) {
            long id = serviceId(term.path("roomServiceId"));
            long houseId = serviceId(term.path("houseServiceId"));
            String name = term.path("name").asText("");
            String unit = term.path("unit").asText("");
            String method = term.path("calculationMethod").asText("");
            String price = term.path("unitPrice").asText("");
            if (id <= 0 || houseId <= 0 || !seen.add(id)
                    || !Objects.equals(identities.get(id), houseId)
                    || !term.path("name").isTextual() || name.isBlank() || name.length() > 100
                    || !term.path("unit").isTextual() || unit.isBlank() || unit.length() > 30
                    || !Set.of("METERED", "PER_PERSON", "PER_ROOM").contains(method)
                    || !price.matches("[0-9]{1,13}([.][0-9]{1,2})?"))
                throw new DomainException(failure, "Bảng giá dịch vụ không hợp lệ hoặc sai phòng");
            result.add(new ServiceTerm(id, houseId, name, unit, method,
                    new BigDecimal(price).setScale(2)));
        }
        result.sort(Comparator.comparingLong(ServiceTerm::roomServiceId));
        return List.copyOf(result);
    }

    private long serviceId(JsonNode value) {
        if (!value.asText("").matches("[1-9][0-9]{0,18}")) return -1;
        try {
            return Long.parseLong(value.asText());
        } catch (NumberFormatException ex) {
            return -1;
        }
    }

    public Optional<ContractPricingQueries.RatePeriod> current(Long contractId) {
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));
        return queries.periods(contractId, today, today).stream().findFirst();
    }

    public Rates forMonth(Long contractId, Long roomId, LocalDate month, Long pinnedRevisionId) {
        boolean found = pinnedRevisionId == null;
        Rates selected = null;
        for (var period : queries.periods(contractId, month, month.plusMonths(1).minusDays(1))) {
            if (Objects.equals(period.revisionId(), pinnedRevisionId)) found = true;
            var terms = signedTerms(roomId, period.services());
            if (selected == null) {
                selected = new Rates(period.revisionId(), period.rent(), terms);
            } else if (selected.rent().compareTo(period.rent()) != 0 || !selected.services().equals(terms)) {
                throw conflict("Kỳ thu có hai bảng giá hợp đồng. Cần tách kỳ và chốt chỉ số tại ngày đổi giá.");
            }
        }
        if (selected == null) throw conflict("Không có phiên bản hợp đồng có hiệu lực trong kỳ thu");
        if (!found) throw conflict("Phiên bản hợp đồng của hóa đơn không còn khớp với kỳ thu");
        // A historical invoice can point to the earlier of two identical tariffs.
        return pinnedRevisionId == null ? selected
                : new Rates(pinnedRevisionId, selected.rent(), selected.services());
    }

    private DomainException conflict(String message) {
        return new DomainException(Failure.CONFLICT, message);
    }
}
