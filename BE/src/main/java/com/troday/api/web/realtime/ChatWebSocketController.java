package com.troday.api.web.realtime;

import com.fasterxml.jackson.databind.JsonNode;
import com.troday.api.dto.OperationContext;
import com.troday.api.exception.DomainException;
import com.troday.api.service.MessagingService;
import com.troday.api.validation.InputNumbers;
import com.troday.api.web.ApiAdvice;

import org.springframework.messaging.handler.annotation.*;
import org.springframework.messaging.simp.annotation.SendToUser;
import org.springframework.stereotype.Controller;

import java.util.Map;

@Controller
public class ChatWebSocketController {
    private final MessagingService service;
    private final ChatSessions sessions;
    private final RealtimeHub hub;
    private final ApiAdvice wire;

    public ChatWebSocketController(MessagingService service, ChatSessions sessions, RealtimeHub hub,
            ApiAdvice wire) {
        this.service = service;
        this.sessions = sessions;
        this.hub = hub;
        this.wire = wire;
    }

    @MessageMapping("/chat")
    @SendToUser(value = "/queue/chat", broadcast = false)
    public Object handle(@Payload JsonNode input, ChatSessions.Identity identity,
            @Header("simpSessionId") String sessionId) {
        String action = input.path("action").asText();
        String requestId = input.path("requestId").asText("");
        var context = new OperationContext(identity.actor(), Map.of(), null);
        try {
            if ("unwatch".equals(action)) {
                sessions.watch(sessionId, null);
                return null;
            }
            Long id = InputNumbers.id(input.path("conversationId"), "conversationId");
            if ("watch".equals(action)) {
                Long peer = service.chatPeer(context, id, false);
                return Map.of("type", "presence", "data",
                        Map.of("userId", peer.toString(), "online", sessions.watch(sessionId, peer)));
            }
            if ("typing".equals(action)) {
                Long peer = service.chatPeer(context, id, true);
                hub.publish(peer, "typing", null, Map.of("conversationId", id,
                        "userId", identity.actor().userId(), "typing", input.path("typing").asBoolean()));
                return null;
            }
            if (requestId.isBlank() || requestId.length() > 100) return null;
            Object result = switch (action) {
                case "send" -> service.sendMessage(context, id, input);
                case "read" -> service.readState(context, id, input);
                default -> null;
            };
            if (result == null) return null;
            // Also acknowledge a retry that found an existing message and produced no new event.
            return Map.of("type", "ack", "requestId", requestId, "data", wire.wireValues(result));
        } catch (DomainException error) {
            return Map.of("type", "error", "requestId", requestId, "error", error.getMessage());
        }
    }
}
