package com.troday.api.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.troday.api.dto.ApiResponseDto;
import com.troday.api.dto.OperationContext;
import com.troday.api.service.AdminService;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class AdminController {
    private final AdminService service;

    public AdminController(AdminService s) {
        service = s;
    }

    @GetMapping(value = "/rooms/{roomId}/reviews", produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> reviews(OperationContext r, @PathVariable("roomId") Long roomId) {
        return ApiResponseDto.ok(
                "/api/v1/rooms/{roomId}/reviews", "GET", service.publicReviews(r, roomId));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping(value = "/reviews", produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> createReview(OperationContext r, @RequestBody JsonNode b) {
        return ApiResponseDto.ok("/api/v1/reviews", "POST", service.createReview(r, b));
    }

    @PostMapping(
            value = "/admin/reviews/{reviewId}/moderation",
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> moderate(
            OperationContext r, @PathVariable("reviewId") Long reviewId, @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/admin/reviews/{reviewId}/moderation",
                "POST",
                service.moderateReview(r, reviewId, b));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping(value = "/reports", produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> report(OperationContext r, @RequestBody JsonNode b) {
        return ApiResponseDto.ok("/api/v1/reports", "POST", service.createReport(r, b));
    }

    @GetMapping(value = "/me/reports", produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> myReports(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/me/reports", "GET", service.myReports(r));
    }

    @GetMapping(value = "/admin/reports", produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> reports(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/admin/reports", "GET", service.adminReports(r));
    }

    @GetMapping(value = "/admin/reports/{reportId}", produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> report(OperationContext r, @PathVariable("reportId") Long reportId) {
        return ApiResponseDto.ok(
                "/api/v1/admin/reports/{reportId}", "GET", service.adminReport(r, reportId));
    }

    @PostMapping(
            value = "/admin/reports/{reportId}/decision",
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> decision(
            OperationContext r, @PathVariable("reportId") Long reportId, @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/admin/reports/{reportId}/decision",
                "POST",
                service.reportDecision(r, reportId, b));
    }

    @GetMapping(value = "/admin/users", produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> users(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/admin/users", "GET", service.users(r));
    }

    @GetMapping(value = "/admin/users/{userId}", produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> user(OperationContext r, @PathVariable("userId") Long userId) {
        return ApiResponseDto.ok("/api/v1/admin/users/{userId}", "GET", service.user(r, userId));
    }

    @PostMapping(value = "/admin/users/{userId}/lock", produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> lock(
            OperationContext r,
            @PathVariable("userId") Long userId,
            @RequestBody(required = false) JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/admin/users/{userId}/lock", "POST", service.lock(r, userId, b));
    }

    @PostMapping(
            value = "/admin/users/{userId}/unlock",
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> unlock(OperationContext r, @PathVariable("userId") Long userId) {
        return ApiResponseDto.ok(
                "/api/v1/admin/users/{userId}/unlock", "POST", service.unlock(r, userId));
    }

    @GetMapping(value = "/contract-templates", produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> templates(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/contract-templates", "GET", service.templateList(r));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping(value = "/admin/contract-templates", produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> createTemplate(OperationContext r, @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/admin/contract-templates", "POST", service.templateCreate(r, b));
    }

    @PatchMapping(
            value = "/admin/contract-templates/{templateId}",
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> updateTemplate(
            OperationContext r,
            @PathVariable("templateId") Long templateId,
            @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/admin/contract-templates/{templateId}",
                "PATCH",
                service.templateUpdate(r, templateId, b));
    }

    @GetMapping(value = "/admin/moderation-actions", produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> actions(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/admin/moderation-actions", "GET", service.actionList(r));
    }

    @GetMapping(
            value = "/admin/moderation-actions/{actionId}",
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> action(OperationContext r, @PathVariable("actionId") Long actionId) {
        return ApiResponseDto.ok(
                "/api/v1/admin/moderation-actions/{actionId}", "GET", service.action(r, actionId));
    }

    @GetMapping(value = "/admin/dashboard", produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> dashboard(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/admin/dashboard", "GET", service.dashboard(r));
    }
}
