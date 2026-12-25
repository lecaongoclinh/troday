package com.troday.api.security;

import com.troday.api.dto.Actor;
import com.troday.api.entity.AuthSession;
import com.troday.api.entity.User;
import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;
import com.troday.api.repository.AdminRepository;
import com.troday.api.repository.AuthSessionRepository;
import com.troday.api.repository.UserRepository;

import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.time.ZoneOffset;

@Component
public class SessionAuthenticator {
    private final AuthSessionRepository sessions;
    private final UserRepository users;
    private final AdminRepository admins;

    public SessionAuthenticator(
            AuthSessionRepository sessions, UserRepository users, AdminRepository admins) {
        this.sessions = sessions;
        this.users = users;
        this.admins = admins;
    }

    public Actor authenticate(String accessToken) {
        if (accessToken == null || accessToken.isBlank())
            throw unauthenticated("Thiếu access token");
        AuthSession session =
                sessions.findBySessionKey(accessToken)
                        .orElseThrow(() -> unauthenticated("Access token không hợp lệ"));
        if (session.getRevokedAt() != null
                || !session.getExpiresAt().isAfter(LocalDateTime.now(ZoneOffset.UTC)))
            throw unauthenticated("Access token hết hạn");
        User user =
                users.findById(session.getUserId())
                        .orElseThrow(() -> unauthenticated("Tài khoản không tồn tại"));
        if (!"ACTIVE".equals(user.getStatus()))
            throw unauthenticated("Tài khoản đã bị khóa hoặc ngừng hoạt động");
        return new Actor(user.getId(), session.getId(), admins.existsById(user.getId()));
    }

    public boolean active(Actor actor) {
        return sessions.isActive(actor.sessionId(), actor.userId(), LocalDateTime.now(ZoneOffset.UTC));
    }

    private DomainException unauthenticated(String message) {
        return new DomainException(Failure.UNAUTHENTICATED, message);
    }
}
