package com.troday.api.web;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.troday.api.dto.ReplayEntry;
import com.troday.api.exception.DomainException;
import com.troday.api.service.IdempotencyService;

import jakarta.servlet.*;
import jakarta.servlet.http.*;

import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.util.ContentCachingResponseWrapper;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;

/** Durable reservation prevents a retry from re-executing an uncertain committed operation. */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 2)
public class IdempotencyFilter extends OncePerRequestFilter {
    private final IdempotencyService replays;
    private final OperationContextResolver contexts;
    private final ObjectMapper mapper;

    public IdempotencyFilter(
            IdempotencyService replays, OperationContextResolver contexts, ObjectMapper mapper) {
        this.replays = replays;
        this.contexts = contexts;
        this.mapper = mapper;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest r) {
        return !r.getRequestURI().startsWith("/api/v1/")
                || !Set.of("POST", "PATCH", "PUT", "DELETE").contains(r.getMethod())
                || r.getHeader("Idempotency-Key") == null
                || r.getRequestURI().endsWith("/join-candidates/search")
                // Retired operations must never replay a cached success from an older deployment.
                || r.getRequestURI().equals("/api/v1/me/residency-links")
                || r.getRequestURI().equals("/api/v1/admin/rental-services")
                || r.getRequestURI().matches("/api/v1/admin/rental-services/[^/]+")
                || r.getRequestURI()
                        .matches("/api/v1/contracts/[^/]+/members/[^/]+/account-invitations")
                || r.getRequestURI().endsWith("/content");
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest r, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String key = r.getHeader("Idempotency-Key");
        if (key.isBlank() || key.length() > 100) {
            error(r, response, 422, "Idempotency-Key không hợp lệ");
            return;
        }
        Long actor = 0L;
        if (r.getHeader("Authorization") != null)
            try {
                actor = contexts.resolve(r).actor().requireUserId();
            } catch (DomainException e) {
                error(r, response, FailureStatus.of(e.failure()), e.getMessage());
                return;
            }
        byte[] body = r.getInputStream().readNBytes(1_048_577);
        if (body.length > 1_048_576) {
            error(r, response, 413, "Nội dung yêu cầu quá lớn");
            return;
        }
        byte[] canonical = body;
        if (body.length > 0)
            try {
                canonical =
                        mapper.writer()
                                .with(SerializationFeature.ORDER_MAP_ENTRIES_BY_KEYS)
                                .writeValueAsBytes(mapper.readValue(body, Object.class));
            } catch (JsonProcessingException ignored) {
            }
        String
                hash =
                        sha(
                                (sha(canonical)
                                                + ":"
                                                + Objects.toString(r.getHeader("If-Match"), "")
                                                + ":"
                                                + Objects.toString(
                                                        r.getHeader("Refresh-Token"), ""))
                                        .getBytes(StandardCharsets.UTF_8)),
                scope =
                        sha(
                                (actor
                                                + ":"
                                                + r.getMethod()
                                                + ":"
                                                + r.getRequestURI()
                                                + ":"
                                                + Objects.toString(r.getQueryString(), "")
                                                + ":"
                                                + key)
                                        .getBytes(StandardCharsets.UTF_8));
        ReplayEntry row = replays.reserve(scope, hash);
        if (row != null) {
            if (!hash.equals(row.payloadHash())) {
                error(
                        r,
                        response,
                        409,
                        "Idempotency-Key đã dùng với nội dung khác",
                        "IDEMPOTENCY_KEY_REUSED");
                return;
            }
            if (!row.completed()) {
                error(
                        r,
                        response,
                        409,
                        "Yêu cầu cùng khóa đang xử lý hoặc cần đối soát kết quả; không gửi lại bằng"
                                + " khóa mới",
                        "REQUEST_IN_PROGRESS");
                return;
            }
            byte[] replay = row.body();
            try {
                var json = mapper.readTree(replay);
                for (String field : List.of("rowVersion", "contentVersion", "profileVersion"))
                    if (json.path("data").hasNonNull(field)) {
                        response.setHeader(
                                "ETag", "\"" + json.path("data").path(field).asText() + "\"");
                        break;
                    }
                if (json.path("meta").hasNonNull("requestId"))
                    response.setHeader(
                            "X-Request-Id", json.path("meta").path("requestId").asText());
            } catch (Exception ignored) {
            }
            response.setStatus(row.status());
            response.setContentType("application/json;charset=UTF-8");
            response.setHeader("Idempotency-Replayed", "true");
            response.getOutputStream().write(replay);
            return;
        }
        HttpServletRequest wrapped =
                new HttpServletRequestWrapper(r) {
                    @Override
                    public ServletInputStream getInputStream() {
                        ByteArrayInputStream input = new ByteArrayInputStream(body);
                        return new ServletInputStream() {
                            public int read() {
                                return input.read();
                            }

                            public boolean isFinished() {
                                return input.available() == 0;
                            }

                            public boolean isReady() {
                                return true;
                            }

                            public void setReadListener(ReadListener l) {
                                throw new UnsupportedOperationException();
                            }
                        };
                    }

                    @Override
                    public BufferedReader getReader() {
                        return new BufferedReader(
                                new InputStreamReader(getInputStream(), StandardCharsets.UTF_8));
                    }
                };
        ContentCachingResponseWrapper cached = new ContentCachingResponseWrapper(response);
        try {
            chain.doFilter(wrapped, cached);
            if (cached.getStatus() < 500)
                replays.complete(scope, cached.getStatus(), cached.getContentAsByteArray());
        } finally {
            cached.copyBodyToResponse();
        }
    }

    private String sha(byte[] b) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(b));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private void error(
            HttpServletRequest request, HttpServletResponse r, int status, String message)
            throws IOException {
        error(request, r, status, message, "HTTP_" + status);
    }

    private void error(
            HttpServletRequest request,
            HttpServletResponse r,
            int status,
            String message,
            String code)
            throws IOException {
        r.setStatus(status);
        r.setContentType("application/json;charset=UTF-8");
        var body = ApiExceptionHandler.errorBody(status, message, request);
        body.put(
                "error",
                Map.of(
                        "code",
                        code,
                        "message",
                        message,
                        "fieldErrors",
                        List.of(),
                        "details",
                        List.of()));
        mapper.writeValue(r.getOutputStream(), body);
    }
}
