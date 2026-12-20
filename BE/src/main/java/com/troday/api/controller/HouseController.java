package com.troday.api.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.troday.api.dto.ApiResponseDto;
import com.troday.api.dto.OperationContext;
import com.troday.api.service.HouseService;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class HouseController {
    private final HouseService service;

    public HouseController(HouseService service) {
        this.service = service;
    }

    @GetMapping("/houses")
    public ApiResponseDto<?> list(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/houses", "GET", service.list(r));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/houses")
    public ApiResponseDto<?> create(OperationContext r, @RequestBody JsonNode b) {
        return ApiResponseDto.ok("/api/v1/houses", "POST", service.create(r, b));
    }

    @GetMapping("/houses/{houseId}")
    public ApiResponseDto<?> detail(OperationContext r, @PathVariable("houseId") Long houseId) {
        return ApiResponseDto.ok("/api/v1/houses/{houseId}", "GET", service.detail(r, houseId));
    }

    @PatchMapping("/houses/{houseId}")
    public ApiResponseDto<?> update(
            OperationContext r, @PathVariable("houseId") Long houseId, @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/houses/{houseId}", "PATCH", service.update(r, houseId, b));
    }

    @GetMapping("/houses/{houseId}/verifications")
    public ApiResponseDto<?> verificationHistory(
            OperationContext r, @PathVariable("houseId") Long houseId) {
        return ApiResponseDto.ok(
                "/api/v1/houses/{houseId}/verifications",
                "GET",
                service.verificationHistory(r, houseId));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/houses/{houseId}/verifications")
    public ApiResponseDto<?> submitVerification(
            OperationContext r, @PathVariable("houseId") Long houseId, @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/houses/{houseId}/verifications",
                "POST",
                service.submitVerification(r, houseId, b));
    }

    @GetMapping("/houses/{houseId}/verifications/{verificationId}")
    public ApiResponseDto<?> verification(
            OperationContext r,
            @PathVariable("houseId") Long houseId,
            @PathVariable("verificationId") Long verificationId) {
        return ApiResponseDto.ok(
                "/api/v1/houses/{houseId}/verifications/{verificationId}",
                "GET",
                service.verification(r, houseId, verificationId));
    }

    @PostMapping("/houses/{houseId}/verifications/{verificationId}/withdraw")
    public ApiResponseDto<?> withdraw(
            OperationContext r,
            @PathVariable("houseId") Long houseId,
            @PathVariable("verificationId") Long verificationId) {
        return ApiResponseDto.ok(
                "/api/v1/houses/{houseId}/verifications/{verificationId}/withdraw",
                "POST",
                service.withdraw(r, houseId, verificationId));
    }

    @GetMapping("/admin/house-verifications")
    public ApiResponseDto<?> adminList(OperationContext r) {
        return ApiResponseDto.ok(
                "/api/v1/admin/house-verifications", "GET", service.adminVerificationList(r));
    }

    @GetMapping("/admin/house-verifications/{verificationId}")
    public ApiResponseDto<?> adminDetail(
            OperationContext r, @PathVariable("verificationId") Long verificationId) {
        return ApiResponseDto.ok(
                "/api/v1/admin/house-verifications/{verificationId}",
                "GET",
                service.adminVerification(r, verificationId));
    }

    @PostMapping("/admin/house-verifications/{verificationId}/decision")
    public ApiResponseDto<?> decision(
            OperationContext r,
            @PathVariable("verificationId") Long verificationId,
            @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/admin/house-verifications/{verificationId}/decision",
                "POST",
                service.decision(r, verificationId, b));
    }

    @PostMapping("/admin/house-verifications/{verificationId}/revoke")
    public ApiResponseDto<?> revoke(
            OperationContext r,
            @PathVariable("verificationId") Long verificationId,
            @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/admin/house-verifications/{verificationId}/revoke",
                "POST",
                service.revoke(r, verificationId, b));
    }

    @GetMapping("/houses/{houseId}/rental-right")
    public ApiResponseDto<?> rentalRight(
            OperationContext r, @PathVariable("houseId") Long houseId) {
        return ApiResponseDto.ok(
                "/api/v1/houses/{houseId}/rental-right", "GET", service.rentalRight(r, houseId));
    }

    @GetMapping("/houses/{houseId}/rooms")
    public ApiResponseDto<?> rooms(OperationContext r, @PathVariable("houseId") Long houseId) {
        return ApiResponseDto.ok(
                "/api/v1/houses/{houseId}/rooms", "GET", service.roomList(r, houseId));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/houses/{houseId}/rooms")
    public ApiResponseDto<?> roomCreate(
            OperationContext r, @PathVariable("houseId") Long houseId, @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/houses/{houseId}/rooms", "POST", service.roomCreate(r, houseId, b));
    }

    @PatchMapping("/rooms/{roomId}")
    public ApiResponseDto<?> roomUpdate(
            OperationContext r, @PathVariable("roomId") Long roomId, @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/rooms/{roomId}", "PATCH", service.roomUpdate(r, roomId, b));
    }

    @PutMapping("/rooms/{roomId}/capacity")
    public ApiResponseDto<?> capacity(
            OperationContext r, @PathVariable("roomId") Long roomId, @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/rooms/{roomId}/capacity", "PUT", service.capacity(r, roomId, b));
    }

    @GetMapping("/rooms/{roomId}")
    public ApiResponseDto<?> roomDetail(OperationContext r, @PathVariable("roomId") Long roomId) {
        return ApiResponseDto.ok("/api/v1/rooms/{roomId}", "GET", service.roomDetail(r, roomId));
    }

    @GetMapping("/rooms/{roomId}/posts")
    public ApiResponseDto<?> roomPosts(
            OperationContext context, @PathVariable("roomId") Long roomId) {
        return ApiResponseDto.ok(
                "/api/v1/rooms/{roomId}/posts", "GET", service.roomPosts(context, roomId));
    }

    @GetMapping("/rooms/{roomId}/residents")
    public ApiResponseDto<?> roomResidents(
            OperationContext r, @PathVariable("roomId") Long roomId) {
        return ApiResponseDto.ok(
                "/api/v1/rooms/{roomId}/residents", "GET", service.roomResidents(r, roomId));
    }

    @GetMapping("/rooms/{roomId}/services")
    public ApiResponseDto<?> roomServices(OperationContext r, @PathVariable("roomId") Long roomId) {
        return ApiResponseDto.ok(
                "/api/v1/rooms/{roomId}/services", "GET", service.roomServices(r, roomId));
    }

    @GetMapping("/landlord/dashboard")
    public ApiResponseDto<?> dashboard(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/landlord/dashboard", "GET", service.dashboard(r));
    }
}
