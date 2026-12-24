package com.troday.api.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.troday.api.dto.ApiResponseDto;
import com.troday.api.dto.OperationContext;
import com.troday.api.service.ResidentService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class ResidentController {
    private final ResidentService service;

    public ResidentController(ResidentService service) {
        this.service = service;
    }

    @GetMapping("/residents")
    public ApiResponseDto<?> residents(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/residents", "GET", service.residents(r));
    }

    @GetMapping("/contracts/{contractId}/members")
    public ApiResponseDto<?> members(
            OperationContext r, @PathVariable("contractId") Long contractId) {
        return ApiResponseDto.ok(
                "/api/v1/contracts/{contractId}/members",
                "GET",
                service.contractMembers(r, contractId));
    }

    @GetMapping("/residents/export")
    public ResponseEntity<byte[]> export(OperationContext r) {
        return ResponseEntity.ok()
                .header("Content-Type", "text/csv; charset=UTF-8")
                .header("Cache-Control", "private, no-store")
                .header("Content-Disposition", "attachment; filename=residents.csv")
                .body(service.exportCsv(r));
    }

    @GetMapping("/occupant-join-requests")
    public ApiResponseDto<?> joins(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/occupant-join-requests", "GET", service.joinList(r));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/occupant-join-requests")
    public ApiResponseDto<?> createJoin(OperationContext r, @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/occupant-join-requests", "POST", service.createJoin(r, b));
    }

    @PostMapping("/occupant-join-requests/{requestId}/consents")
    public ApiResponseDto<?> consent(
            OperationContext r,
            @PathVariable("requestId") Long requestId,
            @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/occupant-join-requests/{requestId}/consents",
                "POST",
                service.consent(r, requestId, b));
    }

    @PostMapping("/occupant-join-requests/{requestId}/cancel")
    public ApiResponseDto<?> cancel(
            OperationContext r,
            @PathVariable("requestId") Long requestId,
            @RequestBody(required = false) JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/occupant-join-requests/{requestId}/cancel",
                "POST",
                service.cancel(r, requestId, b));
    }

    @PostMapping("/occupant-join-requests/{requestId}/approve")
    public ApiResponseDto<?> approve(
            OperationContext r, @PathVariable("requestId") Long requestId) {
        return ApiResponseDto.ok(
                "/api/v1/occupant-join-requests/{requestId}/approve",
                "POST",
                service.approve(r, requestId));
    }

    @PostMapping("/occupant-join-requests/{requestId}/reject")
    public ApiResponseDto<?> reject(
            OperationContext r,
            @PathVariable("requestId") Long requestId,
            @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/occupant-join-requests/{requestId}/reject",
                "POST",
                service.reject(r, requestId, b));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/occupant-join-requests/{requestId}/cancel-hold")
    public ApiResponseDto<?> cancelHold(
            OperationContext r,
            @PathVariable("requestId") Long requestId,
            @RequestBody(required = false) JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/occupant-join-requests/{requestId}/cancel-hold",
                "POST",
                service.cancelHold(r, requestId, b));
    }

    @PostMapping("/occupant-join-requests/{requestId}/complete")
    public ApiResponseDto<?> complete(
            OperationContext r, @PathVariable("requestId") Long requestId) {
        return ApiResponseDto.ok(
                "/api/v1/occupant-join-requests/{requestId}/complete",
                "POST",
                service.complete(r, requestId));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/contracts/{contractId}/members/{memberId}/move-out")
    public ApiResponseDto<?> moveOut(
            OperationContext r,
            @PathVariable("contractId") Long contractId,
            @PathVariable("memberId") Long memberId,
            @RequestBody(required = false) JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/contracts/{contractId}/members/{memberId}/move-out",
                "POST",
                service.moveOut(r, contractId, memberId, b));
    }

    @GetMapping("/contracts/{contractId}/representative-candidates")
    public ApiResponseDto<?> candidates(
            OperationContext r, @PathVariable("contractId") Long contractId) {
        return ApiResponseDto.ok(
                "/api/v1/contracts/{contractId}/representative-candidates",
                "GET",
                service.candidates(r, contractId));
    }

    @GetMapping("/contracts/{contractId}/representative-history")
    public ApiResponseDto<?> history(
            OperationContext r, @PathVariable("contractId") Long contractId) {
        return ApiResponseDto.ok(
                "/api/v1/contracts/{contractId}/representative-history",
                "GET",
                service.representativeHistory(r, contractId));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/contracts/{contractId}/representative-handovers")
    public ApiResponseDto<?> handover(
            OperationContext r,
            @PathVariable("contractId") Long contractId,
            @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/contracts/{contractId}/representative-handovers",
                "POST",
                service.handover(r, contractId, b));
    }
}
