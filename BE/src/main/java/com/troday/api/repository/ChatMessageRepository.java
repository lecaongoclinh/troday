package com.troday.api.repository;

import com.troday.api.entity.ChatMessage;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    Optional<ChatMessage> findBySenderIdAndClientMessageKey(Long senderId, String key);

    Optional<ChatMessage> findByConversationIdAndId(Long conversationId, Long id);

    List<ChatMessage> findByConversationIdOrderByEffectiveSentAtDescIdDesc(
            Long conversationId, Pageable page);

    @Query(
            """
            SELECT m FROM ChatMessage m
            WHERE m.conversationId = :conversationId
              AND (m.effectiveSentAt < :sentAt OR (m.effectiveSentAt = :sentAt AND m.id < :before))
            ORDER BY m.effectiveSentAt DESC, m.id DESC
            """)
    List<ChatMessage> findOlderMessages(
            @Param("conversationId") Long conversationId,
            @Param("sentAt") LocalDateTime sentAt,
            @Param("before") Long before,
            Pageable page);

    @Query(
            """
            SELECT m FROM ChatMessage m
            WHERE m.conversationId = :conversationId
              AND (m.effectiveSentAt > :sentAt OR (m.effectiveSentAt = :sentAt AND m.id > :afterId))
            ORDER BY m.effectiveSentAt ASC, m.id ASC
            """)
    List<ChatMessage> findNewerMessages(
            @Param("conversationId") Long conversationId,
            @Param("sentAt") LocalDateTime sentAt,
            @Param("afterId") Long afterId,
            Pageable page);
}
