package com.troday.api.repository;
import com.troday.api.entity.ChatMessage; import org.springframework.data.jpa.repository.JpaRepository; import java.util.*;
public interface ChatMessageRepository extends JpaRepository<ChatMessage,Long>{Optional<ChatMessage> findBySenderIdAndClientMessageKey(Long senderId,String key); List<ChatMessage> findByConversationIdOrderBySentAtAscIdAsc(Long conversationId); long countByConversationIdAndSenderIdNot(Long conversationId,Long senderId);
 @org.springframework.data.jpa.repository.Query("SELECT m FROM ChatMessage m WHERE m.conversationId = :conversationId AND (:beforeAt IS NULL OR m.sentAt < :beforeAt OR (m.sentAt = :beforeAt AND m.id < :beforeId)) ORDER BY m.sentAt DESC, m.id DESC")
 List<ChatMessage> history(@org.springframework.data.repository.query.Param("conversationId") Long conversationId,
     @org.springframework.data.repository.query.Param("beforeAt") java.time.LocalDateTime beforeAt,
     @org.springframework.data.repository.query.Param("beforeId") Long beforeId, org.springframework.data.domain.Pageable page);
}
