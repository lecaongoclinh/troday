package com.troday.api.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.troday.api.dto.ApiResponseDto;
import com.troday.api.dto.OperationContext;
import com.troday.api.exception.DomainException;
import com.troday.api.security.SessionAuthenticator;
import com.troday.api.service.MessagingService;
import com.troday.api.web.realtime.RealtimeHub;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequestMapping("/api/v1")
public class MessagingController {
    private final MessagingService service;
    private final RealtimeHub hub;
    private final SessionAuthenticator authenticator;

    public MessagingController(
            MessagingService service, RealtimeHub hub, SessionAuthenticator authenticator) {
        this.service = service;
        this.hub = hub;
        this.authenticator = authenticator;
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/conversations/room-inquiries")
    public ApiResponseDto<?> roomInquiry(OperationContext r, @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/conversations/room-inquiries", "POST", service.roomInquiry(r, b));
    }

    @GetMapping("/conversations")
    public ApiResponseDto<?> list(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/conversations", "GET", service.list(r));
    }

    @GetMapping("/conversations/{conversationId}")
    public ApiResponseDto<?> detail(
            OperationContext r, @PathVariable("conversationId") Long conversationId) {
        return ApiResponseDto.ok(
                "/api/v1/conversations/{conversationId}", "GET", service.detail(r, conversationId));
    }

    @GetMapping("/conversations/{conversationId}/messages")
    public ApiResponseDto<?> messages(
            OperationContext r, @PathVariable("conversationId") Long conversationId) {
        return ApiResponseDto.ok(
                "/api/v1/conversations/{conversationId}/messages",
                "GET",
                service.messageList(r, conversationId));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/conversations/{conversationId}/messages")
    public ApiResponseDto<?> send(
            OperationContext r,
            @PathVariable("conversationId") Long conversationId,
            @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/conversations/{conversationId}/messages",
                "POST",
                service.sendMessage(r, conversationId, b));
    }

    @PutMapping("/conversations/{conversationId}/read-state")
    public ApiResponseDto<?> readState(
            OperationContext r,
            @PathVariable("conversationId") Long conversationId,
            @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/conversations/{conversationId}/read-state",
                "PUT",
                service.readState(r, conversationId, b));
    }

    @PatchMapping("/conversations/{conversationId}/preferences")
    public ApiResponseDto<?> preferences(
            OperationContext r,
            @PathVariable("conversationId") Long conversationId,
            @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/conversations/{conversationId}/preferences",
                "PATCH",
                service.preferences(r, conversationId, b));
    }

    @GetMapping("/conversations/{conversationId}/viewing-timeline")
    public ApiResponseDto<?> timeline(
            OperationContext r, @PathVariable("conversationId") Long conversationId) {
        return ApiResponseDto.ok(
                "/api/v1/conversations/{conversationId}/viewing-timeline",
                "GET",
                service.viewingTimeline(r, conversationId));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/roommate-requests/{requestId}/conversation")
    public ApiResponseDto<?> roommateConversation(
            OperationContext r, @PathVariable("requestId") Long requestId) {
        return ApiResponseDto.ok(
                "/api/v1/roommate-requests/{requestId}/conversation",
                "POST",
                service.roommateConversation(r, requestId));
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/conversations/{conversationId}/post-shares")
    public ApiResponseDto<?> share(
            OperationContext r,
            @PathVariable("conversationId") Long conversationId,
            @RequestBody JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/conversations/{conversationId}/post-shares",
                "POST",
                service.sharePost(r, conversationId, b));
    }

    @GetMapping("/me/notifications")
    public ApiResponseDto<?> notifications(OperationContext r) {
        return ApiResponseDto.ok("/api/v1/me/notifications", "GET", service.notificationList(r));
    }

    @GetMapping("/me/notification-counts")
    public ApiResponseDto<?> notificationCounts(OperationContext r) {
        return ApiResponseDto.ok(
                "/api/v1/me/notification-counts", "GET", service.notificationCounts(r));
    }

    @PutMapping("/me/notifications/{notificationId}/read-state")
    public ApiResponseDto<?> notificationRead(
            OperationContext r,
            @PathVariable("notificationId") Long notificationId,
            @RequestBody(required = false) JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/me/notifications/{notificationId}/read-state",
                "PUT",
                service.notificationRead(r, notificationId, b));
    }

    @PostMapping("/me/notifications/read-all")
    public ApiResponseDto<?> notificationReadAll(
            OperationContext r, @RequestBody(required = false) JsonNode b) {
        return ApiResponseDto.ok(
                "/api/v1/me/notifications/read-all", "POST", service.notificationReadAll(r, b));
    }

    @GetMapping(value = "/events", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter events(OperationContext context, HttpServletRequest request) {
        Long user = context.actor().requireUserId();
        String accessToken = request.getHeader("Authorization").substring(7);
        return hub.connect(
                user,
                () -> {
                    try {
                        return authenticator.authenticate(accessToken).userId().equals(user);
                    } catch (DomainException exception) {
                        return false;
                    }
                });
    }
}
