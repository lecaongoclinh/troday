package com.troday.api.repository;

import com.troday.api.entity.AuthSession;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface AuthSessionRepository extends JpaRepository<AuthSession, Long> {
    Optional<AuthSession> findBySessionKey(String sessionKey);

    @Query("""
            select count(s) > 0 from AuthSession s, User u
            where s.id = ?1 and s.userId = ?2 and u.id = s.userId and u.status = 'ACTIVE'
              and s.revokedAt is null and s.expiresAt > ?3
            """)
    boolean isActive(Long sessionId, Long userId, java.time.LocalDateTime now);

    List<AuthSession> findByUserIdOrderByCreatedAtDesc(Long userId);
}
