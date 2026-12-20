package com.troday.api.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.troday.api.dto.ApiResponseDto;
import com.troday.api.dto.OperationContext;
import com.troday.api.dto.account.*;
import com.troday.api.service.AccountService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class AccountController {
    private final AccountService service;

    public AccountController(AccountService service) {
        this.service = service;
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/auth/register")
    public ApiResponseDto<?> register(@Valid @RequestBody RegisterRequest b) {
        return ApiResponseDto.ok("/api/v1/auth/register", "POST", service.register(b));
    }

    @PostMapping("/auth/login")
    public ApiResponseDto<?> login(@Valid @RequestBody LoginRequest b) {
        return ApiResponseDto.ok("/api/v1/auth/login", "POST", service.login(b));
    }

    @GetMapping("/me")
    public ApiResponseDto<?> me(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/me", "GET", service.me(r));
    }

    @PatchMapping("/me/profile")
    public ApiResponseDto<?> profile(OperationContext r, @RequestBody JsonNode b) {
        return ApiResponseDto.ok("/api/v1/me/profile", "PATCH", service.updateProfile(r, b));
    }

    @PatchMapping("/me/notification-settings")
    public ApiResponseDto<?> settings(OperationContext r, @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/me/notification-settings", "PATCH", service.updateSettings(r, b));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/me/identity-verifications")
    public ApiResponseDto<?> submitIdentity(
            OperationContext r, @Valid @RequestBody VerificationRequest b) {
        return ApiResponseDto.ok(
                "/api/v1/me/identity-verifications", "POST", service.submitIdentity(r, b));
    }

    @GetMapping("/me/identity-verifications")
    public ApiResponseDto<?> identityHistory(OperationContext r) {
        return ApiResponseDto.ok(
                "/api/v1/me/identity-verifications", "GET", service.identityHistory(r));
    }

    @PostMapping("/me/identity-verifications/{id}/withdraw")
    public ApiResponseDto<?> withdrawIdentity(OperationContext r, @PathVariable("id") Long id) {
        return ApiResponseDto.ok(
                "/api/v1/me/identity-verifications/{id}/withdraw",
                "POST",
                service.withdrawIdentity(r, id));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/me/landlord-verifications")
    public ApiResponseDto<?> submitLandlord(
            OperationContext r, @Valid @RequestBody VerificationRequest b) {
        return ApiResponseDto.ok(
                "/api/v1/me/landlord-verifications", "POST", service.submitLandlord(r, b));
    }

    @GetMapping("/me/landlord-verifications")
    public ApiResponseDto<?> landlordHistory(OperationContext r) {
        return ApiResponseDto.ok(
                "/api/v1/me/landlord-verifications", "GET", service.landlordHistory(r));
    }

    @PostMapping("/me/landlord-verifications/{id}/withdraw")
    public ApiResponseDto<?> withdrawLandlord(OperationContext r, @PathVariable("id") Long id) {
        return ApiResponseDto.ok(
                "/api/v1/me/landlord-verifications/{id}/withdraw",
                "POST",
                service.withdrawLandlord(r, id));
    }

    @GetMapping("/admin/identity-verifications")
    public ApiResponseDto<?> adminIdentityList(OperationContext r) {
        return ApiResponseDto.ok(
                "/api/v1/admin/identity-verifications", "GET", service.adminIdentityList(r));
    }

    @GetMapping("/admin/identity-verifications/{id}")
    public ApiResponseDto<?> adminIdentity(OperationContext r, @PathVariable("id") Long id) {
        return ApiResponseDto.ok(
                "/api/v1/admin/identity-verifications/{id}", "GET", service.adminIdentity(r, id));
    }

    @PostMapping("/admin/identity-verifications/{id}/decision")
    public ApiResponseDto<?> adminIdentityDecision(
            OperationContext r, @PathVariable("id") Long id, @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/admin/identity-verifications/{id}/decision",
                "POST",
                service.adminIdentityDecision(r, id, b));
    }

    @GetMapping("/admin/landlord-verifications")
    public ApiResponseDto<?> adminLandlordList(OperationContext r) {
        return ApiResponseDto.ok(
                "/api/v1/admin/landlord-verifications", "GET", service.adminLandlordList(r));
    }

    @GetMapping("/admin/landlord-verifications/{id}")
    public ApiResponseDto<?> adminLandlord(OperationContext r, @PathVariable("id") Long id) {
        return ApiResponseDto.ok(
                "/api/v1/admin/landlord-verifications/{id}", "GET", service.adminLandlord(r, id));
    }

    @PostMapping("/admin/landlord-verifications/{id}/decision")
    public ApiResponseDto<?> adminLandlordDecision(
            OperationContext r, @PathVariable("id") Long id, @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/admin/landlord-verifications/{id}/decision",
                "POST",
                service.adminLandlordDecision(r, id, b));
    }

    @PostMapping("/auth/refresh")
    public ApiResponseDto<?> refresh(
            @RequestHeader(value = "Refresh-Token", required = false) String token) {
        return ApiResponseDto.ok("/api/v1/auth/refresh", "POST", service.refresh(token));
    }

    @PostMapping("/auth/logout")
    public ApiResponseDto<?> logout(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/auth/logout", "POST", service.logout(r));
    }

    @GetMapping("/me/sessions")
    public ApiResponseDto<?> sessions(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/me/sessions", "GET", service.sessionList(r));
    }

    @DeleteMapping("/me/sessions/{id}")
    public ApiResponseDto<?> revokeSession(OperationContext r, @PathVariable("id") Long id) {
        return ApiResponseDto.ok(
                "/api/v1/me/sessions/{id}", "DELETE", service.revokeSession(r, id));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/auth/phone-verifications")
    public ApiResponseDto<?> phoneVerification(
            OperationContext r, @Valid @RequestBody PhoneVerificationRequest b) {
        return ApiResponseDto.ok(
                "/api/v1/auth/phone-verifications", "POST", service.phoneVerification(r, b));
    }

    @PostMapping("/auth/phone-verifications/confirm")
    public ApiResponseDto<?> confirmPhone(
            OperationContext r, @Valid @RequestBody PhoneVerificationRequest b) {
        return ApiResponseDto.ok(
                "/api/v1/auth/phone-verifications/confirm", "POST", service.confirmPhone(r, b));
    }

    @ResponseStatus(HttpStatus.ACCEPTED)
    @PostMapping("/auth/password-resets")
    public ApiResponseDto<?> passwordReset(@Valid @RequestBody PasswordResetRequest b) {
        return ApiResponseDto.ok("/api/v1/auth/password-resets", "POST", service.passwordReset(b));
    }

    @PostMapping("/auth/password-resets/verify")
    public ApiResponseDto<?> passwordResetVerify(@Valid @RequestBody PasswordResetRequest b) {
        return ApiResponseDto.ok(
                "/api/v1/auth/password-resets/verify", "POST", service.passwordResetVerify(b));
    }

    @PostMapping("/auth/password-resets/complete")
    public ApiResponseDto<?> passwordResetComplete(@Valid @RequestBody PasswordResetRequest b) {
        return ApiResponseDto.ok(
                "/api/v1/auth/password-resets/complete", "POST", service.passwordResetComplete(b));
    }
}
