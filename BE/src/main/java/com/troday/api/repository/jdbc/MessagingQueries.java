package com.troday.api.repository.jdbc;

import com.troday.api.dto.OperationContext;
import com.troday.api.dto.PageResult;
import com.troday.api.entity.*;
import com.troday.api.repository.*;
import com.troday.api.repository.projection.*;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.*;

@Repository
public class MessagingQueries {
    private final JdbcTemplate jdbc;
    private final WorkflowRepository support;

    public MessagingQueries(JdbcTemplate jdbc, WorkflowRepository support) {
        this.jdbc = jdbc;
        this.support = support;
    }

    public List<Map<String, Object>> findOpenRoomViewingsForPriceChange(Long roomId) {
        return jdbc.queryForList(
                "SELECT conversation_id AS conversationId,tenant_id AS tenantId,MIN(id) AS"
                        + " viewingId FROM room_viewing_requests WHERE room_id=? AND"
                        + " (status='SCHEDULED' OR (status='COMPLETED' AND"
                        + " rental_decision IN ('WAITING','AGREED')))"
                        + " GROUP BY conversation_id,tenant_id",
                roomId);
    }

    private static final String MESSAGE_TIME = messageTime("m");
    private static final String READ_TIME =
            "COALESCE(" + messageTime("read_message") + ", p.last_read_at)";
    private static final String READ_CURSOR_JOIN =
            """
LEFT JOIN api_conversation_read_cursors rc
  ON rc.conversation_id = p.conversation_id AND rc.user_id = p.user_id
LEFT JOIN chat_messages read_message
  ON read_message.id = rc.last_message_id AND read_message.conversation_id = p.conversation_id
""";
    private static final String UNREAD_MESSAGES =
            """
            m.sender_id <> p.user_id
            AND (%1$s IS NULL OR %2$s > %1$s OR (%2$s = %1$s AND m.id > rc.last_message_id))
            """
                    .formatted(READ_TIME, MESSAGE_TIME);

    private static String messageTime(String alias) {
        return ChatMessage.EFFECTIVE_SENT_AT_SQL
                .replace("sent_at", alias + ".sent_at")
                .replace("created_at", alias + ".created_at");
    }

    public List<Map<String, Object>> lockPostsForRoomInquiry(Long postsId) {
        return jdbc.queryForList("SELECT id FROM posts WHERE id=? FOR UPDATE", postsId);
    }

    public List<Long> lockApiRoomInquiriesForRoomInquiry(
            Long postId, Long tenantId, Long landlordId) {
        return jdbc.queryForList(
                "SELECT conversation_id FROM api_room_inquiries WHERE post_id=? AND tenant_id=? AND"
                        + " landlord_id=? FOR UPDATE",
                Long.class,
                postId,
                tenantId,
                landlordId);
    }

    public List<Long> lockConversationsForRoomInquiry(
            Long postId, Long userId, Long userIdArgument) {
        return jdbc.queryForList(
                "SELECT c.id FROM conversations c WHERE c.post_id=? AND c.type='ROOM_INQUIRY' AND"
                    + " EXISTS(SELECT id FROM conversation_participants WHERE conversation_id=c.id"
                    + " AND user_id=?) AND EXISTS(SELECT id FROM conversation_participants WHERE"
                    + " conversation_id=c.id AND user_id=?) AND (SELECT COUNT(*) FROM"
                    + " conversation_participants WHERE conversation_id=c.id)=2 LIMIT 1 FOR UPDATE",
                Long.class,
                postId,
                userId,
                userIdArgument);
    }

    public int insertApiRoomInquiriesForRoomInquiry(
            Long postId, Long tenantId, Long landlordId, Long conversationId) {
        return jdbc.update(
                "INSERT IGNORE INTO"
                    + " api_room_inquiries(post_id,tenant_id,landlord_id,conversation_id) VALUES"
                    + " (?,?,?,?)",
                postId,
                tenantId,
                landlordId,
                conversationId);
    }

    public int updateConversationParticipantsForRoomInquiry(Long conversationId, Long userId) {
        return jdbc.update(
                "UPDATE conversation_participants SET deleted=FALSE,archived=FALSE WHERE"
                        + " conversation_id=? AND user_id=? AND left_at IS NULL",
                conversationId,
                userId);
    }

    public PageResult<Long> findConversationsPageForList(List<Object> userId, OperationContext r) {
        String from =
                """
FROM conversations c
JOIN conversation_participants self ON self.conversation_id = c.id
JOIN conversation_participants peer ON peer.conversation_id = c.id AND peer.user_id <> self.user_id
JOIN users u ON u.id = peer.user_id
LEFT JOIN chat_messages m ON m.id = (
    SELECT latest.id FROM chat_messages latest WHERE latest.conversation_id = c.id
    ORDER BY %s DESC, latest.id DESC LIMIT 1
)
WHERE self.user_id = ? AND self.deleted = FALSE AND self.archived = FALSE AND self.left_at IS NULL
  AND (SELECT COUNT(*) FROM conversation_participants p WHERE p.conversation_id = c.id) = 2
"""
                        .formatted(messageTime("latest"));
        return support.page(
                r,
                from,
                "c.id",
                "CONCAT_WS(' ', c.id, u.full_name, m.content)",
                MESSAGE_TIME + " DESC, m.id DESC, c.id DESC",
                userId,
                Map.of("type", "c.type"));
    }

    public List<Map<String, Object>> lockUsersForSendMessage(Long usersId) {
        return jdbc.queryForList("SELECT id FROM users WHERE id=? FOR UPDATE", usersId);
    }

    public List<Long> findFilesForSendMessage(Long chatMessageId) {
        return jdbc.queryForList(
                "SELECT id FROM files WHERE chat_message_id=? ORDER BY id",
                Long.class,
                chatMessageId);
    }

    public boolean existsFilesForSendMessage(long filesId) {
        return support.exists(
                "SELECT id FROM files WHERE id=? AND chat_message_id IS NOT NULL", filesId);
    }

    public int updateFilesForSendMessage(Long chatMessageId, long filesId) {
        return jdbc.update("UPDATE files SET chat_message_id=? WHERE id=?", chatMessageId, filesId);
    }

    public Long lockConversationParticipantsForReadState(Long conversationId, Long userId) {
        return jdbc.queryForObject(
                "SELECT id FROM conversation_participants WHERE conversation_id=? AND user_id=? FOR"
                        + " UPDATE",
                Long.class,
                conversationId,
                userId);
    }

    public int insertApiConversationReadCursorsForReadState(
            Long conversationId, Long userId, Long lastMessageId) {
        return jdbc.update(
                "INSERT INTO api_conversation_read_cursors(conversation_id,user_id,last_message_id)"
                        + " VALUES (?,?,?) ON DUPLICATE KEY UPDATE"
                        + " last_message_id=VALUES(last_message_id)",
                conversationId,
                userId,
                lastMessageId);
    }

    public int insertApiConversationReadCursorsForReadState2(
            Long conversationId, Long userId, Long lastMessageId) {
        return jdbc.update(
                "INSERT INTO api_conversation_read_cursors(conversation_id,user_id,last_message_id)"
                        + " VALUES (?,?,?) ON DUPLICATE KEY UPDATE"
                        + " last_message_id=GREATEST(last_message_id,VALUES(last_message_id))",
                conversationId,
                userId,
                lastMessageId);
    }

    public List<Map<String, Object>> findRoomViewingRequestsForViewingTimeline(
            Long conversationId) {
        return jdbc.queryForList(
                "SELECT id,room_id AS roomId,starts_at AS startsAt,ends_at AS"
                    + " endsAt,status,rental_decision AS rentalDecision FROM room_viewing_requests"
                    + " WHERE conversation_id=? ORDER BY starts_at DESC",
                conversationId);
    }

    public List<Map<String, Object>> findRoomViewingProposalsForViewingTimeline(
            Long conversationId) {
        return jdbc.queryForList(
                "SELECT id,starts_at AS startsAt,CASE WHEN status='PENDING' AND"
                    + " starts_at<=UTC_TIMESTAMP(6) THEN 'EXPIRED' ELSE status END AS status FROM"
                    + " room_viewing_proposals WHERE conversation_id=? ORDER BY starts_at DESC",
                conversationId);
    }

    public List<Map<String, Object>> lockRoommateRequestsForRoommateConversation(
            Long roommateRequestsId) {
        return jdbc.queryForList(
                "SELECT id FROM roommate_requests WHERE id=? FOR UPDATE", roommateRequestsId);
    }

    public List<Map<String, Object>> lockUsersForSharePost(Long usersId) {
        return jdbc.queryForList("SELECT id FROM users WHERE id=? FOR UPDATE", usersId);
    }

    public void countNotificationsForNotificationList(
            Long userId, Map<Long, Map<String, String>> previews) {
        jdbc.query(
                """
                SELECT n.id, u.full_name, m.message_type, m.content
                FROM notifications n
                JOIN conversation_participants p ON p.conversation_id = n.resource_id
                    AND p.user_id = n.user_id AND p.left_at IS NULL AND p.deleted = FALSE
                JOIN chat_messages m ON m.id = CAST(SUBSTRING(n.event_key, 9) AS UNSIGNED)
                    AND m.conversation_id = n.resource_id AND m.sender_id <> n.user_id
                JOIN users u ON u.id = m.sender_id
                WHERE n.user_id = ? AND n.type = 'NEW_MESSAGE' AND n.resource_type = 'CONVERSATION'
                    AND n.event_key = CONCAT('message:', m.id)
                    AND (SELECT COUNT(*) FROM conversation_participants cp
                         WHERE cp.conversation_id = n.resource_id) = 2
                """,
                rs -> {
                    String content =
                            switch (rs.getString("message_type")) {
                                case "IMAGE" -> "Đã gửi ảnh";
                                case "POST_SHARE" -> "Đã chia sẻ tin phòng";
                                default -> rs.getString("content");
                            };
                    if (content != null && !content.isBlank()) {
                        previews.put(
                                rs.getLong("id"),
                                Map.of(
                                        "senderName",
                                        rs.getString("full_name"),
                                        "content",
                                        content));
                    }
                },
                userId);
    }

    public Long countConversationParticipantsForNotificationCounts(Long userId) {
        return jdbc.queryForObject(
                """
                SELECT COUNT(*)
                FROM conversation_participants p
                """
                        + READ_CURSOR_JOIN
                        + """
JOIN chat_messages m ON m.conversation_id = p.conversation_id
WHERE p.user_id = ? AND p.deleted = FALSE AND p.archived = FALSE AND p.left_at IS NULL
  AND (SELECT COUNT(*) FROM conversation_participants cp WHERE cp.conversation_id = p.conversation_id) = 2
  AND
"""
                        + UNREAD_MESSAGES,
                Long.class,
                userId);
    }

    public Map<String, Object> lockRoommateRequestsForEnsureCanSend(Long roommateRequestsId) {
        return jdbc.queryForMap(
                "SELECT status,ended_at FROM roommate_requests WHERE id=? FOR UPDATE",
                roommateRequestsId);
    }

    public boolean existsConversationParticipantsForEnsureCanSend(Long conversationId) {
        return support.exists(
                "SELECT id FROM conversation_participants WHERE conversation_id=? AND left_at IS"
                        + " NOT NULL",
                conversationId);
    }

    public boolean existsUsersForEnsureCanSend(Long usersId) {
        return support.exists("SELECT id FROM users WHERE id=? AND status='ACTIVE'", usersId);
    }

    public Map<String, Object> countChatMessagesForConversationRead(
            Long conversationId, Long userId) {
        return jdbc.queryForObject(
                """
SELECT %s AS last_read_at, rc.last_message_id,
  (SELECT COUNT(*) FROM chat_messages m WHERE m.conversation_id = p.conversation_id AND
"""
                                .formatted(READ_TIME)
                        + UNREAD_MESSAGES
                        + """
                            ) AS unread_count
                          FROM conversation_participants p
                          """
                        + READ_CURSOR_JOIN
                        + """
                          WHERE p.conversation_id = ? AND p.user_id = ?
                          """,
                (rs, index) -> {
                    Map<String, Object> result = new LinkedHashMap<>();
                    result.put("lastReadAt", rs.getObject("last_read_at", LocalDateTime.class));
                    result.put("lastReadMessageId", rs.getObject("last_message_id", Long.class));
                    result.put("unreadCount", rs.getLong("unread_count"));
                    return result;
                },
                conversationId,
                userId);
    }

    public boolean existsUsersForPublishMessage(Long usersId) {
        return support.exists("SELECT id FROM users WHERE id=? AND in_app_enabled=TRUE", usersId);
    }

    public int insertConversationParticipantsForEnsureParticipant(
            Long conversationId, Long userId) {
        return jdbc.update(
                "INSERT IGNORE INTO conversation_participants(conversation_id,user_id,joined_at)"
                        + " VALUES (?,?,UTC_TIMESTAMP(6))",
                conversationId,
                userId);
    }

    public boolean existsConversationParticipantsForMember(Long conversationId, Long userId) {
        return support.exists(
                "SELECT id FROM conversation_participants WHERE conversation_id=? AND user_id=? AND"
                        + " left_at IS NULL",
                conversationId,
                userId);
    }

    public List<Map<String, Object>> findConversationParticipantsForConversation(
            Long conversationId) {
        return jdbc.query(
                """
                SELECT p.user_id, u.full_name, u.role, p.joined_at, p.muted, p.archived, p.deleted,
                       %s AS last_read_at, rc.last_message_id
                FROM conversation_participants p JOIN users u ON u.id = p.user_id
                %s
                WHERE p.conversation_id = ? ORDER BY p.id
                """.formatted(READ_TIME, READ_CURSOR_JOIN),
                (rs, index) -> {
                    Map<String, Object> participant = new LinkedHashMap<>(Map.of(
                                "userId",
                                rs.getLong("user_id"),
                                "fullName",
                                rs.getString("full_name"),
                                "role",
                                rs.getString("role"),
                                "joinedAt",
                                rs.getTimestamp("joined_at").toLocalDateTime(),
                                "muted",
                                rs.getBoolean("muted"),
                                "archived",
                                rs.getBoolean("archived"),
                                "deleted",
                                rs.getBoolean("deleted")));
                    participant.put("lastReadAt", rs.getObject("last_read_at", LocalDateTime.class));
                    participant.put("lastReadMessageId", rs.getObject("last_message_id", Long.class));
                    return participant;
                },
                conversationId);
    }

    public List<Long> findFilesForMessage(Long chatMessageId) {
        return jdbc.queryForList(
                "SELECT id FROM files WHERE chat_message_id=?", Long.class, chatMessageId);
    }
}
