package com.troday.api.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.troday.api.dto.ApiResponseDto;
import com.troday.api.dto.OperationContext;
import com.troday.api.service.ContractService;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class ContractController {
    private final ContractService service;

    public ContractController(ContractService service) {
        this.service = service;
    }

    @GetMapping("/contracts")
    public ApiResponseDto<?> list(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/contracts", "GET", service.list(r));
    }

    @GetMapping("/contracts/{contractId}")
    public ApiResponseDto<?> detail(
            OperationContext r, @PathVariable("contractId") Long contractId) {
        return ApiResponseDto.ok(
                "/api/v1/contracts/{contractId}", "GET", service.detail(r, contractId));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/contracts")
    public ApiResponseDto<?> create(OperationContext r, @RequestBody JsonNode b) {
        return ApiResponseDto.ok("/api/v1/contracts", "POST", service.create(r, b));
    }

    @GetMapping("/viewings/{viewingId}/contract-impact")
    public ApiResponseDto<?> impact(OperationContext r, @PathVariable("viewingId") Long viewingId) {
        return ApiResponseDto.ok(
                "/api/v1/viewings/{viewingId}/contract-impact",
                "GET",
                service.contractImpact(r, viewingId));
    }

    @GetMapping("/contracts/{contractId}/revisions")
    public ApiResponseDto<?> revisions(
            OperationContext r, @PathVariable("contractId") Long contractId) {
        return ApiResponseDto.ok(
                "/api/v1/contracts/{contractId}/revisions",
                "GET",
                service.revisionList(r, contractId));
    }

    @PostMapping("/contracts/{contractId}/revision-requests")
    public ApiResponseDto<?> revisionRequest(
            OperationContext r,
            @PathVariable("contractId") Long contractId,
            @RequestBody(required = false) JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/contracts/{contractId}/revision-requests",
                "POST",
                service.revisionRequest(r, contractId, b));
    }

    @PatchMapping("/contracts/{contractId}/revisions/{revisionId}")
    public ApiResponseDto<?> patchRevision(
            OperationContext r,
            @PathVariable("contractId") Long contractId,
            @PathVariable("revisionId") Long revisionId,
            @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/contracts/{contractId}/revisions/{revisionId}",
                "PATCH",
                service.patchRevision(r, contractId, revisionId, b));
    }

    @PostMapping("/contracts/{contractId}/revisions/{revisionId}/submit")
    public ApiResponseDto<?> submit(
            OperationContext r,
            @PathVariable("contractId") Long contractId,
            @PathVariable("revisionId") Long revisionId) {
        return ApiResponseDto.ok(
                "/api/v1/contracts/{contractId}/revisions/{revisionId}/submit",
                "POST",
                service.submitRevision(r, contractId, revisionId));
    }

    @PostMapping("/contracts/{contractId}/confirm")
    public ApiResponseDto<?> confirm(
            OperationContext r,
            @PathVariable("contractId") Long contractId,
            @RequestBody(required = false) JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/contracts/{contractId}/confirm",
                "POST",
                service.confirm(r, contractId, b));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/contracts/{contractId}/move-ins")
    public ApiResponseDto<?> moveIn(
            OperationContext r,
            @PathVariable("contractId") Long contractId,
            @RequestBody(required = false) JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/contracts/{contractId}/move-ins",
                "POST",
                service.moveIn(r, contractId, b));
    }

    @PostMapping("/contracts/{contractId}/cancel")
    public ApiResponseDto<?> cancel(
            OperationContext r,
            @PathVariable("contractId") Long contractId,
            @RequestBody(required = false) JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/contracts/{contractId}/cancel", "POST", service.cancel(r, contractId, b));
    }

    @PostMapping("/contracts/{contractId}/members/{memberId}/cancel")
    public ApiResponseDto<?> cancelMember(
            OperationContext r,
            @PathVariable("contractId") Long contractId,
            @PathVariable("memberId") Long memberId,
            @RequestBody(required = false) JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/contracts/{contractId}/members/{memberId}/cancel",
                "POST",
                service.cancelMember(r, contractId, memberId, b));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/contract-imports")
    public ApiResponseDto<?> importPaper(OperationContext r, @RequestBody JsonNode b) {
        return ApiResponseDto.ok("/api/v1/contract-imports", "POST", service.importPaper(r, b));
    }
}
