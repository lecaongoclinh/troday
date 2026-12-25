package com.troday.api.web.realtime;

import com.troday.api.dto.Actor;
import com.troday.api.security.SessionAuthenticator;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.messaging.*;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessageType;
import org.springframework.messaging.simp.stomp.*;
import org.springframework.messaging.support.*;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.*;
import org.springframework.web.socket.handler.*;

import java.io.IOException;
import java.security.Principal;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/** One authenticated identity and one private subscription per WebSocket. */
@Component
public class ChatSessions implements ChannelInterceptor, WebSocketHandlerDecoratorFactory {
    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(ChatSessions.class);

    public record Identity(Actor actor) implements Principal {
        public String getName() { return actor.userId().toString(); }
    }

    private static final class Connection {
        final WebSocketSession socket;
        volatile Identity identity;
        volatile Long watching;
        volatile boolean subscribed;

        Connection(WebSocketSession socket) { this.socket = socket; }
    }

    private final Map<String, Connection> connections = new ConcurrentHashMap<>();
    private final SessionAuthenticator auth;
    private final ObjectProvider<SimpMessagingTemplate> broker;

    public ChatSessions(SessionAuthenticator auth, ObjectProvider<SimpMessagingTemplate> broker) {
        this.auth = auth;
        this.broker = broker;
    }

    @Override
    public WebSocketHandler decorate(WebSocketHandler handler) {
        return new WebSocketHandlerDecorator(handler) {
            @Override
            public void afterConnectionEstablished(WebSocketSession socket) throws Exception {
                connections.put(socket.getId(), new Connection(socket));
                super.afterConnectionEstablished(socket);
            }

            @Override
            public void afterConnectionClosed(WebSocketSession socket, CloseStatus status) throws Exception {
                Connection c = connections.remove(socket.getId());
                try {
                    super.afterConnectionClosed(socket, status);
                } finally {
                    if (c != null && c.subscribed) notifyWatchers(c.identity.actor().userId());
                }
            }
        };
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        var headers = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (headers == null || headers.getCommand() == null
                || headers.getCommand() == StompCommand.DISCONNECT) return message;
        Connection c = connections.get(headers.getSessionId());
        if (c == null) throw denied();
        switch (headers.getCommand()) {
            case CONNECT, STOMP -> {
                String bearer = headers.getFirstNativeHeader("Authorization");
                headers.removeNativeHeader("Authorization");
                if (c.identity != null || bearer == null || !bearer.startsWith("Bearer ")) throw denied();
                c.identity = new Identity(auth.authenticate(bearer.substring(7)));
                headers.setUser(c.identity);
            }
            case SUBSCRIBE -> {
                check(c, headers);
                if (c.subscribed || !"/user/queue/chat".equals(headers.getDestination())) throw denied();
                c.subscribed = true;
                notifyWatchers(c.identity.actor().userId());
            }
            case SEND -> {
                check(c, headers);
                if (!c.subscribed || !"/app/chat".equals(headers.getDestination())) throw denied();
            }
            default -> throw denied();
        }
        return message;
    }

    private void check(Connection c, StompHeaderAccessor headers) {
        if (c.identity == null || !c.identity.equals(headers.getUser())
                || !auth.active(c.identity.actor())) throw denied();
    }

    private MessagingException denied() {
        return new MessagingException("Không có quyền truy cập kênh chat");
    }

    @Scheduled(fixedDelay = 15000)
    public void expireSessions() {
        for (Connection c : connections.values()) {
            if (c.identity != null && !auth.active(c.identity.actor())) {
                try {
                    c.socket.close(CloseStatus.POLICY_VIOLATION);
                } catch (IOException ignored) {
                    // The transport may already be closing.
                }
            }
        }
    }

    public boolean watch(String sessionId, Long peer) {
        Connection c = connections.get(sessionId);
        if (c == null) return false;
        c.watching = peer;
        return peer != null && online(peer);
    }

    private boolean online(Long user) {
        return connections.values().stream()
                .anyMatch(c -> c.subscribed && user.equals(c.identity.actor().userId()));
    }

    private void notifyWatchers(Long user) {
        boolean online = online(user);
        connections.values().stream()
                .filter(c -> c.subscribed && user.equals(c.watching))
                .forEach(c -> send(c, "presence", Map.of("userId", user.toString(), "online", online)));
    }

    public void publish(Long user, String type, Object data) {
        connections.values().stream()
                .filter(c -> c.subscribed && user.equals(c.identity.actor().userId()))
                .forEach(c -> send(c, type, data));
    }

    private void send(Connection c, String type, Object data) {
        // Ordered STOMP deliveries need independent mutable headers for each device.
        String id = c.socket.getId();
        try {
            if (!c.socket.isOpen() || !auth.active(c.identity.actor())) return;
            var headers = SimpMessageHeaderAccessor.create(SimpMessageType.MESSAGE);
            headers.setSessionId(id);
            headers.setLeaveMutable(true);
            broker.getObject().convertAndSendToUser(id, "/queue/chat",
                    Map.of("type", type, "data", data), headers.getMessageHeaders());
        } catch (MessagingException | org.springframework.dao.DataAccessException error) {
            // One disconnected device must not prevent delivery to the remaining devices.
            log.warn("Cannot deliver chat event {} to session {}", type, id, error);
        }
    }
}
