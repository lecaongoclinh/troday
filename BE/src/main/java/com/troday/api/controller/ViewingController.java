package com.troday.api.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.troday.api.dto.ApiResponseDto;
import com.troday.api.dto.OperationContext;
import com.troday.api.service.ViewingService;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class ViewingController {
    private final ViewingService service;

    public ViewingController(ViewingService service) {
        this.service = service;
    }

    @GetMapping("/viewing-proposals")
    public ApiResponseDto<?> proposalList(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/viewing-proposals", "GET", service.proposalList(r));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/viewing-proposals")
    public ApiResponseDto<?> createProposal(OperationContext r, @RequestBody JsonNode b) {
        return ApiResponseDto.ok("/api/v1/viewing-proposals", "POST", service.createProposal(r, b));
    }

    @PostMapping("/viewing-proposals/{proposalId}/decision")
    public ApiResponseDto<?> decision(
            OperationContext r,
            @PathVariable("proposalId") Long proposalId,
            @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/viewing-proposals/{proposalId}/decision",
                "POST",
                service.proposalDecision(r, proposalId, b));
    }

    @PostMapping("/viewing-proposals/{proposalId}/withdraw")
    public ApiResponseDto<?> withdraw(
            OperationContext r, @PathVariable("proposalId") Long proposalId) {
        return ApiResponseDto.ok(
                "/api/v1/viewing-proposals/{proposalId}/withdraw",
                "POST",
                service.withdrawProposal(r, proposalId));
    }

    @GetMapping("/viewings")
    public ApiResponseDto<?> list(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/viewings", "GET", service.viewingList(r));
    }

    @GetMapping("/viewings/{viewingId}")
    public ApiResponseDto<?> detail(OperationContext r, @PathVariable("viewingId") Long viewingId) {
        return ApiResponseDto.ok(
                "/api/v1/viewings/{viewingId}", "GET", service.viewingDetail(r, viewingId));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/viewings")
    public ApiResponseDto<?> create(OperationContext r, @RequestBody JsonNode b) {
        return ApiResponseDto.ok("/api/v1/viewings", "POST", service.createViewing(r, b));
    }

    @PostMapping("/viewings/{viewingId}/attendance")
    public ApiResponseDto<?> attendance(
            OperationContext r,
            @PathVariable("viewingId") Long viewingId,
            @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/viewings/{viewingId}/attendance",
                "POST",
                service.attendance(r, viewingId, b));
    }

    @PostMapping("/viewings/{viewingId}/cancel")
    public ApiResponseDto<?> cancel(
            OperationContext r,
            @PathVariable("viewingId") Long viewingId,
            @RequestBody(required = false) JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/viewings/{viewingId}/cancel", "POST", service.cancel(r, viewingId, b));
    }

    @PostMapping("/viewings/{viewingId}/rental-decision")
    public ApiResponseDto<?> rentalDecision(
            OperationContext r,
            @PathVariable("viewingId") Long viewingId,
            @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/viewings/{viewingId}/rental-decision",
                "POST",
                service.rentalDecision(r, viewingId, b));
    }
}
