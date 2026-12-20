package com.troday.api.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.troday.api.dto.ApiResponseDto;
import com.troday.api.dto.OperationContext;
import com.troday.api.service.RoommateService;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class RoommateController {
    private final RoommateService service;

    public RoommateController(RoommateService service) {
        this.service = service;
    }

    @GetMapping("/me/roommate-profile")
    public ApiResponseDto<?> myProfile(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/me/roommate-profile", "GET", service.myProfile(r));
    }

    @GetMapping("/roommate-areas")
    public ApiResponseDto<?> areas(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/roommate-areas", "GET", service.areas(r));
    }

    @PutMapping("/me/roommate-profile")
    public ApiResponseDto<?> saveProfile(OperationContext r, @RequestBody JsonNode b) {
        return ApiResponseDto.ok("/api/v1/me/roommate-profile", "PUT", service.saveProfile(r, b));
    }

    @GetMapping("/roommate-profiles/{profileId}")
    public ApiResponseDto<?> profile(
            OperationContext r, @PathVariable("profileId") Long profileId) {
        return ApiResponseDto.ok(
                "/api/v1/roommate-profiles/{profileId}",
                "GET",
                service.publicProfile(r, profileId));
    }

    @GetMapping("/lifestyle-criteria")
    public ApiResponseDto<?> criteria(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/lifestyle-criteria", "GET", service.criterionList(r));
    }

    @GetMapping("/me/roommate-profile/lifestyles")
    public ApiResponseDto<?> lifestyles(OperationContext r) {
        return ApiResponseDto.ok(
                "/api/v1/me/roommate-profile/lifestyles", "GET", service.myLifestyles(r));
    }

    @PutMapping("/me/roommate-profile/lifestyles")
    public ApiResponseDto<?> saveLifestyles(OperationContext r, @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/me/roommate-profile/lifestyles", "PUT", service.saveLifestyles(r, b));
    }

    @GetMapping("/roommate-matches")
    public ApiResponseDto<?> matches(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/roommate-matches", "GET", service.matches(r));
    }

    @PutMapping("/roommate-matches/{profileId}/feedback")
    public ApiResponseDto<?> feedback(
            OperationContext r,
            @PathVariable("profileId") Long profileId,
            @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/roommate-matches/{profileId}/feedback",
                "PUT",
                service.feedback(r, profileId, b));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/admin/lifestyle-criteria")
    public ApiResponseDto<?> createCriterion(OperationContext r, @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/admin/lifestyle-criteria", "POST", service.adminCreateCriterion(r, b));
    }

    @PatchMapping("/admin/lifestyle-criteria/{criterionId}")
    public ApiResponseDto<?> updateCriterion(
            OperationContext r,
            @PathVariable("criterionId") Long criterionId,
            @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/admin/lifestyle-criteria/{criterionId}",
                "PATCH",
                service.adminUpdateCriterion(r, criterionId, b));
    }

    @GetMapping("/roommate-requests")
    public ApiResponseDto<?> requests(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/roommate-requests", "GET", service.requestList(r));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/roommate-requests")
    public ApiResponseDto<?> send(OperationContext r, @RequestBody JsonNode b) {
        return ApiResponseDto.ok("/api/v1/roommate-requests", "POST", service.sendRequest(r, b));
    }

    @PostMapping("/roommate-requests/{requestId}/response")
    public ApiResponseDto<?> response(
            OperationContext r,
            @PathVariable("requestId") Long requestId,
            @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/roommate-requests/{requestId}/response",
                "POST",
                service.respond(r, requestId, b));
    }

    @PostMapping("/roommate-requests/{requestId}/cancel")
    public ApiResponseDto<?> cancel(
            OperationContext r,
            @PathVariable("requestId") Long requestId,
            @RequestBody(required = false) JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/roommate-requests/{requestId}/cancel",
                "POST",
                service.cancel(r, requestId, b));
    }

    @PostMapping("/roommate-requests/{requestId}/end")
    public ApiResponseDto<?> end(
            OperationContext r,
            @PathVariable("requestId") Long requestId,
            @RequestBody(required = false) JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/roommate-requests/{requestId}/end", "POST", service.end(r, requestId, b));
    }
}
