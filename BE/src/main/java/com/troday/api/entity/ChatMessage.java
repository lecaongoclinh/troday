package com.troday.api.entity;

import com.troday.api.validation.ValueRules;

import jakarta.persistence.*;

import org.hibernate.annotations.Formula;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "chat_messages",
        uniqueConstraints = @UniqueConstraint(columnNames = {"sender_id", "client_message_key"}))
public class ChatMessage {
    // Legacy Windows writes can be seven hours behind the database insertion time.
    public static final String EFFECTIVE_SENT_AT_SQL =
            """
            CASE WHEN ABS(TIME_TO_SEC(TIMEDIFF(created_at, sent_at)) - 25200) < 10
                 THEN ADDTIME(sent_at, '07:00:00') ELSE sent_at END
            """;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "conversation_id", nullable = false)
    private Long conversationId;

    @Column(name = "sender_id", nullable = false)
    private Long senderId;

    @Column(name = "client_message_key", nullable = false)
    private String clientMessageKey;

    @Column(name = "message_type", nullable = false)
    private String messageType = "TEXT";

    @Lob private String content;

    @Column(name = "shared_post_id")
    private Long sharedPostId;

    @JdbcTypeCode(SqlTypes.LOCAL_DATE_TIME)
    @Column(name = "sent_at", nullable = false)
    private LocalDateTime sentAt;

    @JdbcTypeCode(SqlTypes.LOCAL_DATE_TIME)
    @Formula(EFFECTIVE_SENT_AT_SQL)
    private LocalDateTime effectiveSentAt;

    public Long getId() {
        return id;
    }

    public Long getConversationId() {
        return conversationId;
    }

    public void setConversationId(Long v) {
        conversationId = v;
    }

    public Long getSenderId() {
        return senderId;
    }

    public void setSenderId(Long v) {
        senderId = v;
    }

    public String getClientMessageKey() {
        return clientMessageKey;
    }

    public void setClientMessageKey(String v) {
        clientMessageKey = v;
    }

    public String getMessageType() {
        return messageType;
    }

    public void setMessageType(String v) {
        messageType =
                ValueRules.oneOf(
                        v,
                        "ChatMessage.message_type",
                        false,
                        "TEXT",
                        "IMAGE",
                        "SYSTEM",
                        "POST_SHARE");
    }

    public String getContent() {
        return content;
    }

    public void setContent(String v) {
        content = v;
    }

    public Long getSharedPostId() {
        return sharedPostId;
    }

    public void setSharedPostId(Long v) {
        sharedPostId = v;
    }

    public LocalDateTime getSentAt() {
        return effectiveSentAt == null ? sentAt : effectiveSentAt;
    }

    public void setSentAt(LocalDateTime v) {
        sentAt = v;
    }
}
