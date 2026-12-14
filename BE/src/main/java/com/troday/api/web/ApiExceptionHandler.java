package com.troday.api.web;

import com.fasterxml.jackson.databind.*;
import com.troday.api.exception.DomainException;

import jakarta.persistence.PersistenceException;
import jakarta.servlet.http.HttpServletRequest;

import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.http.server.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

import java.sql.SQLException;
import java.time.Instant;
import java.util.*;

@RestControllerAdvice
public class ApiExceptionHandler {
    @ExceptionHandler({
        org.springframework.web.servlet.resource.NoResourceFoundException.class,
        org.springframework.web.servlet.NoHandlerFoundException.class
    })
    public ResponseEntity<?> missingEndpoint(Exception exception, HttpServletRequest request) {
        return error(404, "Không tìm thấy tài nguyên", request);
    }

    @ExceptionHandler(DomainException.class)
    public ResponseEntity<?> application(DomainException exception, HttpServletRequest request) {
        return error(FailureStatus.of(exception.failure()), exception.getMessage(), request);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<?> validation(
            MethodArgumentNotValidException exception, HttpServletRequest request) {
        Map<String, Object> body =
                new LinkedHashMap<>(errorBody(422, "Thông tin gửi lên không hợp lệ", request));
        var fields =
                exception.getBindingResult().getFieldErrors().stream()
                        .map(
                                field ->
                                        Map.of(
                                                "field",
                                                field.getField(),
                                                "message",
                                                Objects.toString(
                                                        field.getDefaultMessage(), "Không hợp lệ")))
                        .toList();
        body.put(
                "error",
                Map.of(
                        "code",
                        "HTTP_422",
                        "message",
                        "Thông tin gửi lên không hợp lệ",
                        "fieldErrors",
                        fields,
                        "details",
                        List.of()));
        return ResponseEntity.unprocessableEntity().body(body);
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<?> domain(ResponseStatusException e, HttpServletRequest r) {
        return error(e.getStatusCode().value(), e.getReason(), r);
    }

    @ExceptionHandler({
        HttpMessageNotReadableException.class,
        IllegalArgumentException.class,
        MethodArgumentTypeMismatchException.class
    })
    public ResponseEntity<?> invalid(Exception e, HttpServletRequest r) {
        return error(422, "Thông tin gửi lên không hợp lệ", r);
    }

    @ExceptionHandler({DataAccessException.class, PersistenceException.class})
    public ResponseEntity<?> database(Exception e, HttpServletRequest r) {
        if (e instanceof EmptyResultDataAccessException)
            return error(404, "Không tìm thấy dữ liệu", r);
        Throwable cause = e;
        while (cause.getCause() != null) cause = cause.getCause();
        // SQL domain SIGNAL/constraints are conflicts, never expose SQL or personal data.
        if (cause instanceof SQLException sql && "45000".equals(sql.getSQLState()))
            return error(409, sql.getMessage(), r);
        if (cause instanceof SQLException sql
                && ("40001".equals(sql.getSQLState())
                        || sql.getSQLState() != null && sql.getSQLState().startsWith("23")))
            return error(
                    409,
                    "Thao tác không đáp ứng trạng thái, sức chứa hoặc dữ liệu liên quan. Hãy tải"
                            + " lại dữ liệu.",
                    r);
        LoggerFactory.getLogger(ApiAdvice.class)
                .error("Database request failed: {}", r.getAttribute("requestId"), e);
        return error(500, "Không thể xử lý dữ liệu", r);
    }

    private ResponseEntity<?> error(int status, String detail, HttpServletRequest request) {
        return ResponseEntity.status(status).body(errorBody(status, detail, request));
    }

    public static Map<String, Object> errorBody(int status, String detail, HttpServletRequest r) {
        Map<String, Object> body = new LinkedHashMap<>();
        Instant now = Instant.now();
        body.put("success", false);
        body.put("detail", Objects.toString(detail, "Yêu cầu thất bại"));
        body.put("data", null);
        body.put(
                "error",
                Map.of(
                        "code",
                        "HTTP_" + status,
                        "message",
                        Objects.toString(detail, "Yêu cầu thất bại"),
                        "fieldErrors",
                        List.of(),
                        "details",
                        List.of()));
        body.put(
                "meta",
                Map.of(
                        "requestId",
                        Objects.toString(r.getAttribute("requestId"), ""),
                        "timestamp",
                        now));
        body.put("timestamp", now);
        return body;
    }
}
