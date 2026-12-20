package com.troday.api.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.troday.api.dto.ApiResponseDto;
import com.troday.api.dto.OperationContext;
import com.troday.api.service.ContractChangeService;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class ContractChangeController {
    private final ContractChangeService service;

    public ContractChangeController(ContractChangeService service) {
        this.service = service;
    }

    @GetMapping(
            value = "/contracts/{contractId}/change-requests",
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> list(
            OperationContext request, @PathVariable("contractId") Long contractId) {
        return ApiResponseDto.ok(
                "/api/v1/contracts/{contractId}/change-requests",
                "GET",
                service.list(request, contractId));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping(
            value = "/contracts/{contractId}/change-requests",
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> create(
            OperationContext request,
            @PathVariable("contractId") Long contractId,
            @RequestBody(required = false) JsonNode body) {
        return ApiResponseDto.ok(
                "/api/v1/contracts/{contractId}/change-requests",
                "POST",
                service.create(request, contractId, body));
    }

    @GetMapping(
            value = "/contract-change-requests/{requestId}",
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> detail(
            OperationContext request, @PathVariable("requestId") Long requestId) {
        return ApiResponseDto.ok(
                "/api/v1/contract-change-requests/{requestId}",
                "GET",
                service.detail(request, requestId));
    }

    @PostMapping(
            value = "/contract-change-requests/{requestId}/decision",
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> decision(
            OperationContext request,
            @PathVariable("requestId") Long requestId,
            @RequestBody(required = false) JsonNode body) {
        return ApiResponseDto.ok(
                "/api/v1/contract-change-requests/{requestId}/decision",
                "POST",
                service.decision(request, requestId, body));
    }

    @PostMapping(
            value = "/contract-change-requests/{requestId}/confirm",
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> confirm(
            OperationContext request,
            @PathVariable("requestId") Long requestId,
            @RequestBody(required = false) JsonNode body) {
        return ApiResponseDto.ok(
                "/api/v1/contract-change-requests/{requestId}/confirm",
                "POST",
                service.confirm(request, requestId, body));
    }

    @PostMapping(
            value = "/contract-change-requests/{requestId}/cancel",
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> cancel(
            OperationContext request,
            @PathVariable("requestId") Long requestId,
            @RequestBody(required = false) JsonNode body) {
        return ApiResponseDto.ok(
                "/api/v1/contract-change-requests/{requestId}/cancel",
                "POST",
                service.cancel(request, requestId, body));
    }

    @PostMapping(
            value = "/contract-change-requests/{requestId}/apply",
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> apply(
            OperationContext request, @PathVariable("requestId") Long requestId) {
        return ApiResponseDto.ok(
                "/api/v1/contract-change-requests/{requestId}/apply",
                "POST",
                service.apply(request, requestId));
    }

    @GetMapping(
            value = "/contracts/{contractId}/transfer-options",
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponseDto<?> transferOptions(
            OperationContext request, @PathVariable("contractId") Long contractId) {
        return ApiResponseDto.ok(
                "/api/v1/contracts/{contractId}/transfer-options",
                "GET",
                service.transferOptions(request, contractId));
    }
}
