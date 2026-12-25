package com.troday.api.web;

import com.fasterxml.jackson.databind.*;
import com.troday.api.dto.ApiResponseDto;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.core.MethodParameter;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageConverter;
import org.springframework.http.server.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.ResponseBodyAdvice;

import java.util.*;

@RestControllerAdvice
public class ApiAdvice implements ResponseBodyAdvice<Object> {
    private final ObjectMapper mapper;

    public ApiAdvice(ObjectMapper mapper) {
        this.mapper = mapper;
    }

    public boolean supports(MethodParameter p, Class<? extends HttpMessageConverter<?>> c) {
        return true;
    }

    public Object beforeBodyWrite(
            Object body,
            MethodParameter p,
            MediaType type,
            Class<? extends HttpMessageConverter<?>> c,
            ServerHttpRequest req,
            ServerHttpResponse res) {
        if (!(body instanceof ApiResponseDto<?> envelope)) return body;
        HttpServletRequest request = ((ServletServerHttpRequest) req).getServletRequest();
        Object data = envelope.data();
        JsonNode resource = mapper.valueToTree(data);
        for (String key : List.of("rowVersion", "contentVersion", "profileVersion"))
            if (resource.hasNonNull(key)) {
                res.getHeaders().setETag("\"" + resource.path(key).asText() + "\"");
                break;
            }
        Map<String, Object> meta = new LinkedHashMap<>();
        meta.put(
                "requestId",
                Objects.toString(request.getAttribute("requestId"), UUID.randomUUID().toString()));
        meta.put("timestamp", envelope.timestamp());
        if (data instanceof Map<?, ?> page
                && page.get("page") instanceof Number
                && page.get("totalItems") instanceof Number) {
            meta.put(
                    "pagination",
                    Map.of(
                            "page",
                            page.get("page"),
                            "pageSize",
                            page.get("pageSize"),
                            "total",
                            page.get("totalItems"),
                            "totalItems",
                            page.get("totalItems"),
                            "totalPages",
                            page.get("totalPages")));
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("success", true);
        out.put("api", req.getURI().getPath());
        out.put("method", req.getMethod().name());
        out.put("data", wireValues(mapper.valueToTree(data), ""));
        out.put("meta", meta);
        out.put("error", null);
        out.put("timestamp", envelope.timestamp());
        return out;
    }

    public JsonNode wireValues(Object data) {
        return wireValues(mapper.valueToTree(data), "");
    }

    private JsonNode wireValues(JsonNode value, String key) {
        if (value.isObject()) {
            var out = mapper.createObjectNode();
            value.fields()
                    .forEachRemaining(
                            e -> out.set(e.getKey(), wireValues(e.getValue(), e.getKey())));
            return out;
        }
        if (value.isArray()) {
            var out = mapper.createArrayNode();
            value.forEach(v -> out.add(wireValues(v, key.endsWith("Ids") ? "id" : key)));
            return out;
        }
        if (value.isNumber() && (key.equals("id") || key.endsWith("Id")))
            return mapper.getNodeFactory().textNode(value.asText());
        if (value.isNumber()
                && Set.of(
                                "rentAmount",
                                "depositAmount",
                                "rentPrice",
                                "unitPrice",
                                "price",
                                "amount",
                                "total",
                                "quantity",
                                "previousReading",
                                "currentReading",
                                "effectiveUnitPrice",
                                "unitPriceOverride",
                                "budgetMin",
                                "budgetMax")
                        .contains(key))
            return mapper.getNodeFactory().textNode(value.decimalValue().toPlainString());
        return value;
    }
}
