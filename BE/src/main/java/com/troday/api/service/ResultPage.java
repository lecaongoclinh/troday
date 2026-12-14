package com.troday.api.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.troday.api.dto.OperationContext;

import org.springframework.stereotype.Component;

import java.text.Normalizer;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;

/**
 * Application-side pagination for bounded legacy collections; database pages pass through
 * unchanged.
 */
@Component
public class ResultPage {
    private final ObjectMapper mapper;

    public ResultPage(ObjectMapper mapper) {
        this.mapper = mapper;
    }

    public Map<String, Object> apply(Object value, OperationContext criteria) {
        Map<String, Object> result = new LinkedHashMap<>();
        Object rows = value;
        if (value instanceof Map<?, ?> container) {
            container.forEach((key, item) -> result.put(String.valueOf(key), item));
            if (container.get("page") instanceof Number
                    || !(container.get("items") instanceof List<?>)) return result;
            rows = container.get("items");
        }
        if (!(rows instanceof List<?> list))
            throw new IllegalArgumentException("Expected a collection result");
        int page = criteria.positive("page", 1, Integer.MAX_VALUE);
        int size = criteria.positive("pageSize", 20, 100);
        String query =
                normalize(Objects.toString(criteria.parameter("q"), criteria.parameter("search")));
        List<?> filtered = list.stream().filter(row -> matches(row, query, criteria)).toList();
        long offset = (long) (page - 1) * size;
        int from = (int) Math.min(offset, filtered.size());
        int to = (int) Math.min(offset + size, filtered.size());
        result.put("items", filtered.subList(from, to));
        result.put("page", page);
        result.put("pageSize", size);
        result.put("totalItems", filtered.size());
        result.put("totalPages", (filtered.size() + size - 1) / size);
        result.put("hasNext", to < filtered.size());
        return result;
    }

    private boolean matches(Object value, String query, OperationContext criteria) {
        JsonNode node = mapper.valueToTree(value);
        for (String key :
                List.of(
                        "status",
                        "type",
                        "houseId",
                        "roomId",
                        "contractId",
                        "tenantId",
                        "role",
                        "action",
                        "actorUserId")) {
            String expected = criteria.parameter(key);
            if (expected != null
                    && !expected.isBlank()
                    && node.has(key)
                    && !expected.equals(node.path(key).asText())) return false;
        }
        return query.isBlank() || normalize(node.toString()).contains(query);
    }

    private static String normalize(String value) {
        return value == null
                ? ""
                : Normalizer.normalize(value, Normalizer.Form.NFD)
                        .replaceAll("\\p{M}", "")
                        .replace('đ', 'd')
                        .replace('Đ', 'D')
                        .toLowerCase(Locale.ROOT)
                        .trim();
    }
}
