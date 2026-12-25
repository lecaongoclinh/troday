package com.troday.api.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.troday.api.dto.OperationContext;
import com.troday.api.entity.*;
import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;
import com.troday.api.realtime.RealtimePublisher;
import com.troday.api.repository.*;
import com.troday.api.repository.jdbc.MessagingQueries;
import com.troday.api.validation.InputNumbers;

import jakarta.transaction.Transactional;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class MessagingService {
    private final ResultPage pages;

    private final MessagingQueries queries;

    private final DomainPolicy domain;
    private final RealtimePublisher hub;
    private final ConversationRepository conversations;
    private final ConversationParticipantRepository participants;
    private final ChatMessageRepository messages;
    private final NotificationRepository notifications;
    private final PostRepository posts;
    private final RoommateRequestRepository roommateRequests;

    public MessagingService(
            ConversationRepository c,
            ConversationParticipantRepository p,
            ChatMessageRepository m,
            NotificationRepository n,
            PostRepository posts,
            RoommateRequestRepository rr,
            MessagingQueries queries,
            DomainPolicy domain,
            RealtimePublisher hub,
            ResultPage pages) {
        conversations = c;
        participants = p;
        messages = m;
        notifications = n;
        this.posts = posts;
        roommateRequests = rr;
        this.queries = queries;
        this.domain = domain;
        this.hub = hub;
        this.pages = pages;
    }

    @Transactional
    public Map<String, ?> roomInquiry(OperationContext r, JsonNode b) {
        Long me = r.actor().requireUserId();
        Long postId = requiredLong(b, "postId");
        queries.lockPostsForRoomInquiry(postId);
        Post post =
                posts.findById(postId)
                        .filter(this::publicPost)
                        .orElseThrow(() -> notFound("Tin không còn khả dụng"));
        if (me.equals(post.getLandlordId())) throw bad("Không thể tự mở hội thoại với chính mình");
        List<Long> ids =
                queries.lockApiRoomInquiriesForRoomInquiry(postId, me, post.getLandlordId());
        if (ids.isEmpty())
            ids = queries.lockConversationsForRoomInquiry(postId, me, post.getLandlordId());
        Conversation c =
                ids.isEmpty()
                        ? conversations.save(
                                newConversation("ROOM_INQUIRY", post.getRoomId(), postId, null))
                        : domain.current(Conversation.class, ids.get(0));
        ensureParticipant(c.getId(), me);
        ensureParticipant(c.getId(), post.getLandlordId());
        queries.insertApiRoomInquiriesForRoomInquiry(postId, me, post.getLandlordId(), c.getId());
        queries.updateConversationParticipantsForRoomInquiry(c.getId(), me);
        return conversationData(c, me);
    }

    public Map<String, Object> list(OperationContext r) {
        Long me = r.actor().requireUserId();
        return pages.apply(
                queries.findConversationsPageForList(List.of(me), r)
                        .map(id -> conversationData(conversations.findById(id).orElseThrow(), me))
                        .asMap(),
                r);
    }

    public Map<String, Object> detail(OperationContext r, Long id) {
        Long me = r.actor().requireUserId();
        Conversation c = member(id, me);
        return pages.apply(conversationData(c, me), r);
    }

    public List<?> messageList(OperationContext r, Long id) {
        member(id, r.actor().requireUserId());
        int limit;
        boolean newer = r.parameter("after") != null;
        if (newer && r.parameter("before") != null) throw bad("Chỉ được chọn một mốc tin nhắn");
        Long cursorId;
        try {
            limit = Integer.parseInt(Objects.requireNonNullElse(r.parameter("limit"), "30"));
            String cursor = r.parameter(newer ? "after" : "before");
            cursorId = cursor == null ? null : Long.valueOf(cursor);
        } catch (NumberFormatException e) {
            throw bad("Mốc tin nhắn hoặc số lượng tin không hợp lệ");
        }
        if (limit < 1 || limit > 100) throw bad("Số lượng tin phải từ 1 đến 100");

        PageRequest page = PageRequest.of(0, limit);
        List<ChatMessage> rows;
        if (cursorId == null) {
            rows = messages.findByConversationIdOrderByEffectiveSentAtDescIdDesc(id, page);
        } else {
            ChatMessage cursor =
                    messages.findByConversationIdAndId(id, cursorId)
                            .orElseThrow(() -> bad("Mốc tin nhắn không thuộc hội thoại"));
            if (newer)
                return messages.findNewerMessages(id, cursor.getSentAt(), cursorId, page).stream()
                        .map(this::messageData)
                        .toList();
            rows = messages.findOlderMessages(id, cursor.getSentAt(), cursorId, page);
        }
        List<Map<String, Object>> result = new ArrayList<>(rows.size());
        for (int i = rows.size() - 1; i >= 0; i--) result.add(messageData(rows.get(i)));
        return result;
    }

    @Transactional
    public Map<String, ?> sendMessage(OperationContext r, Long id, JsonNode b) {
        Long me = r.actor().requireUserId();
        Conversation c = member(id, me);
        ensureCanSend(c);
        String key = text(b, "clientMessageKey"),
                type = text(b, "type"),
                content = text(b, "content");
        if (key.isBlank() || !Set.of("TEXT", "IMAGE").contains(type))
            throw bad("Cần clientMessageKey và type TEXT/IMAGE");
        if ("TEXT".equals(type) && (content.isBlank() || content.length() > 2000))
            throw bad("Nội dung cần từ 1 đến 2000 ký tự");
        JsonNode fileIds = b.path("fileIds");
        if ("IMAGE".equals(type) && (!fileIds.isArray() || fileIds.isEmpty() || fileIds.size() > 8))
            throw bad("Tin ảnh cần từ 1 đến 8 tệp CHAT_IMAGE");
        queries.lockUsersForSendMessage(me);
        Optional<ChatMessage> old = messages.findBySenderIdAndClientMessageKey(me, key);
        if (old.isPresent()) {
            ChatMessage m = old.get();
            List<Long> previous = queries.findFilesForSendMessage(m.getId());
            List<Long> incoming = new ArrayList<>();
            if (fileIds.isArray()) fileIds.forEach(f -> incoming.add(InputNumbers.id(f, "fileIds")));
            Collections.sort(incoming);
            if (!id.equals(m.getConversationId())
                    || !type.equals(m.getMessageType())
                    || !content.equals(Objects.toString(m.getContent(), ""))
                    || !previous.equals(incoming))
                throw conflict("Khóa tin nhắn đã được dùng với nội dung khác");
            return messageResult(m);
        }
        if (fileIds.isArray())
            for (JsonNode fid : fileIds) {
                domain.activeFile(InputNumbers.id(fid, "fileIds"), me, "CHAT_IMAGE");
                if (queries.existsFilesForSendMessage(InputNumbers.id(fid, "fileIds")))
                    throw conflict("Ảnh đã thuộc tin nhắn khác");
            }
        ChatMessage m = new ChatMessage();
        m.setConversationId(id);
        m.setSenderId(me);
        m.setClientMessageKey(key);
        m.setMessageType(type);
        m.setContent(content);
        m.setSentAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
        m = messages.saveAndFlush(m);
        if (fileIds.isArray())
            for (JsonNode fid : fileIds) queries.updateFilesForSendMessage(m.getId(), InputNumbers.id(fid, "fileIds"));
        publishMessage(c, m, me);
        return messageResult(m);
    }

    @Transactional
    public void notifyRoomPriceChanged(
            Long roomId,
            Long landlordId,
            String roomNumber,
            BigDecimal previousRent,
            BigDecimal newRent) {
        List<Map<String, Object>> recipients = queries.findOpenRoomViewingsForPriceChange(roomId);
        if (recipients.isEmpty()) return;

        String eventKey = "room-price:" + roomId + ":" + UUID.randomUUID();
        String title = "Giá phòng đã thay đổi";
        String content =
                "Chủ trọ đã cập nhật giá thuê phòng "
                        + roomNumber
                        + " từ "
                        + previousRent.stripTrailingZeros().toPlainString()
                        + " đ/tháng thành "
                        + newRent.stripTrailingZeros().toPlainString()
                        + " đ/tháng. Vui lòng xem lại giá mới trước khi tiếp tục thuê.";
        Set<Long> notifiedTenants = new HashSet<>();
        for (Map<String, Object> recipient : recipients) {
            Long conversationId = ((Number) recipient.get("conversationId")).longValue();
            Long tenantId = ((Number) recipient.get("tenantId")).longValue();
            Long viewingId = ((Number) recipient.get("viewingId")).longValue();
            Conversation conversation = conversations.findById(conversationId).orElse(null);
            if (conversation == null
                    || !"ROOM_INQUIRY".equals(conversation.getType())
                    || !roomId.equals(conversation.getRoomId())
                    || !queries.existsConversationParticipantsForMember(
                            conversationId, landlordId)) {
                continue;
            }

            ChatMessage message = new ChatMessage();
            message.setConversationId(conversationId);
            message.setSenderId(landlordId);
            message.setClientMessageKey(UUID.randomUUID().toString());
            message.setMessageType("SYSTEM");
            message.setContent(content);
            message.setSentAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
            message = messages.saveAndFlush(message);
            publishSystemMessage(conversation, message);

            if (notifiedTenants.add(tenantId) && queries.existsUsersForPublishMessage(tenantId)) {
                createNotification(
                        tenantId,
                        "ROOM_PRICE_CHANGED",
                        title,
                        content,
                        "ROOM_VIEWING",
                        viewingId,
                        eventKey);
            }
        }
    }

    @Transactional
    public Map<String, ?> readState(OperationContext r, Long id, JsonNode b) {
        Long me = r.actor().requireUserId();
        member(id, me);
        Long messageId = requiredLong(b, "lastReadMessageId");
        ChatMessage m =
                messages.findById(messageId).orElseThrow(() -> notFound("Không tìm thấy tin nhắn"));
        if (!m.getConversationId().equals(id)) throw bad("Tin nhắn không thuộc hội thoại");
        Long pid = queries.lockConversationParticipantsForReadState(id, me);
        ConversationParticipant p = domain.current(ConversationParticipant.class, pid);
        LocalDateTime lastReadAt = (LocalDateTime) conversationReadData(id, me).get("lastReadAt");
        if (lastReadAt == null || m.getSentAt().isAfter(lastReadAt)) {
            p.setLastReadAt(m.getSentAt());
            queries.insertApiConversationReadCursorsForReadState(id, me, messageId);
        } else if (m.getSentAt().equals(lastReadAt))
            queries.insertApiConversationReadCursorsForReadState2(id, me, messageId);
        participants.saveAndFlush(p);
        Map<String, Object> read = conversationReadData(id, me);
        read.put("conversationId", id);
        var receipt = new LinkedHashMap<>(read);
        receipt.put("readerId", me);
        hub.publish(me, "read", null, receipt);
        receipt = new LinkedHashMap<>(receipt);
        receipt.remove("unreadCount");
        hub.publish(otherMember(id, me), "read", null, receipt);
        return read;
    }

    private Long otherMember(Long id, Long me) {
        return participants.findByConversationId(id).stream()
                .map(ConversationParticipant::getUserId).filter(uid -> !uid.equals(me))
                .findFirst().orElseThrow(() -> forbidden("Không tìm thấy người nhận"));
    }

    @Transactional
    public Long chatPeer(OperationContext context, Long id, boolean typing) {
        Long me = context.actor().requireUserId();
        Conversation conversation = member(id, me);
        if (typing) ensureCanSend(conversation);
        return otherMember(id, me);
    }

    @Transactional
    public Map<String, ?> preferences(OperationContext r, Long id, JsonNode b) {
        Long me = r.actor().requireUserId();
        member(id, me);
        ConversationParticipant p =
                participants.findByConversationIdAndUserId(id, me).orElseThrow();
        if (b.has("muted")) p.setMuted(b.get("muted").asBoolean());
        if (b.has("archived")) p.setArchived(b.get("archived").asBoolean());
        if (b.has("deleted")) p.setDeleted(b.get("deleted").asBoolean());
        participants.save(p);
        return Map.of(
                "conversationId",
                id,
                "muted",
                p.isMuted(),
                "archived",
                p.isArchived(),
                "deleted",
                p.isDeleted());
    }

    public Map<String, Object> viewingTimeline(OperationContext r, Long id) {
        member(id, r.actor().requireUserId());
        return pages.apply(
                Map.of(
                        "viewings",
                        queries.findRoomViewingRequestsForViewingTimeline(id),
                        "proposals",
                        queries.findRoomViewingProposalsForViewingTimeline(id)),
                r);
    }

    @Transactional
    public Map<String, ?> roommateConversation(OperationContext r, Long requestId) {
        Long me = r.actor().requireUserId();
        queries.lockRoommateRequestsForRoommateConversation(requestId);
        RoommateRequest x =
                roommateRequests
                        .findById(requestId)
                        .orElseThrow(() -> notFound("Không tìm thấy kết nối"));
        if (!x.getSenderId().equals(me) && !x.getReceiverId().equals(me))
            throw forbidden("Không phải thành viên kết nối");
        if (!"ACCEPTED".equals(x.getStatus()) || x.getEndedAt() != null)
            throw conflict("Kết nối đã kết thúc");
        Conversation c =
                conversations
                        .findByRoommateRequestId(requestId)
                        .orElseGet(() -> newConversation("ROOMMATE", null, null, requestId));
        c = conversations.save(c);
        ensureParticipant(c.getId(), x.getSenderId());
        ensureParticipant(c.getId(), x.getReceiverId());
        return conversationData(c, me);
    }

    @Transactional
    public Map<String, ?> sharePost(OperationContext r, Long id, JsonNode b) {
        Long me = r.actor().requireUserId();
        Conversation c = member(id, me);
        if (!"ROOMMATE".equals(c.getType())) throw bad("Chỉ chia sẻ tin trong kết nối ở ghép");
        ensureCanSend(c);
        Long postId = requiredLong(b, "postId");
        Post p =
                posts.findById(postId)
                        .filter(this::publicPost)
                        .orElseThrow(() -> notFound("Tin không còn khả dụng"));
        String key = text(b, "clientMessageKey");
        if (key.isBlank()) throw bad("Cần clientMessageKey");
        queries.lockUsersForSharePost(me);
        Optional<ChatMessage> old = messages.findBySenderIdAndClientMessageKey(me, key);
        if (old.isPresent()) {
            ChatMessage m = old.get();
            if (!id.equals(m.getConversationId())
                    || !"POST_SHARE".equals(m.getMessageType())
                    || !postId.equals(m.getSharedPostId()))
                throw conflict("Khóa tin nhắn đã dùng với nội dung khác");
            return messageData(m);
        }
        ChatMessage m = new ChatMessage();
        m.setConversationId(id);
        m.setSenderId(me);
        m.setClientMessageKey(key);
        m.setMessageType("POST_SHARE");
        m.setSharedPostId(p.getId());
        m.setSentAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
        m = messages.saveAndFlush(m);
        publishMessage(c, m, me);
        return messageData(m);
    }

    public Map<String, Object> notificationList(OperationContext r) {
        Long me = r.actor().requireUserId();
        String read = r.parameter("isRead"), type = r.parameter("type");
        Map<Long, Map<String, String>> previews = new HashMap<>();
        if (type == null || "NEW_MESSAGE".equals(type)) {
            queries.countNotificationsForNotificationList(me, previews);
        }
        return pages.apply(
                notifications.findByUserIdOrderByCreatedAtDescIdDesc(me).stream()
                        .filter(n -> read == null || Boolean.parseBoolean(read) == n.isRead())
                        .filter(n -> type == null || type.equals(n.getType()))
                        .map(
                                n -> {
                                    var data = notificationData(n);
                                    var preview = previews.get(n.getId());
                                    if (preview != null) data.put("messagePreview", preview);
                                    return data;
                                })
                        .toList(),
                r);
    }

    public Map<String, Object> notificationCounts(OperationContext r) {
        Long me = r.actor().requireUserId();
        long unread = notifications.countByUserIdAndReadFalse(me);
        Long messagesUnread = queries.countConversationParticipantsForNotificationCounts(me);
        return pages.apply(
                Map.of("notificationsUnread", unread, "messagesUnread", messagesUnread), r);
    }

    @Transactional
    public Map<String, ?> notificationRead(OperationContext r, Long id, JsonNode b) {
        Long me = r.actor().requireUserId();
        Notification n =
                notifications
                        .findById(id)
                        .filter(x -> x.getUserId().equals(me))
                        .orElseThrow(() -> notFound("Không tìm thấy thông báo"));
        if (b != null && b.has("isRead") && !b.get("isRead").asBoolean())
            throw bad("Chỉ hỗ trợ đánh dấu đã đọc");
        n.setRead(true);
        if (n.getReadAt() == null)
            n.setReadAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
        return notificationData(notifications.save(n));
    }

    @Transactional
    public Map<String, ?> notificationReadAll(OperationContext r, JsonNode b) {
        Long me = r.actor().requireUserId();
        LocalDateTime cutoff;
        try {
            cutoff =
                    b != null && b.hasNonNull("throughCreatedAt")
                            ? OffsetDateTime.parse(text(b, "throughCreatedAt"))
                                    .withOffsetSameInstant(ZoneOffset.UTC)
                                    .toLocalDateTime()
                            : LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS);
        } catch (Exception e) {
            throw bad("throughCreatedAt cần thời gian có múi giờ");
        }
        int count = 0;
        for (Notification n : notifications.findByUserIdOrderByCreatedAtDescIdDesc(me))
            if (!n.isRead() && !n.getCreatedAt().isAfter(cutoff)) {
                n.setRead(true);
                n.setReadAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
                notifications.save(n);
                count++;
            }
        return Map.of("updatedCount", count);
    }

    private void ensureCanSend(Conversation c) {
        if ("ROOMMATE".equals(c.getType())) {
            Map<String, Object> state =
                    queries.lockRoommateRequestsForEnsureCanSend(c.getRoommateRequestId());
            if (!"ACCEPTED".equals(state.get("status")) || state.get("ended_at") != null)
                throw conflict("Kết nối đã kết thúc");
        }
        if (queries.existsConversationParticipantsForEnsureCanSend(c.getId()))
            throw conflict("Thành viên đã rời hội thoại");
        for (var p : participants.findByConversationId(c.getId()))
            if (!queries.existsUsersForEnsureCanSend(p.getUserId()))
                throw conflict("Tài khoản trong hội thoại không hoạt động");
    }

    private Map<String, Object> conversationReadData(Long conversationId, Long viewerId) {
        return queries.countChatMessagesForConversationRead(conversationId, viewerId);
    }

    private Map<String, Object> messageResult(ChatMessage m) {
        return Map.of("message", messageData(m), "eventId", "message:" + m.getId());
    }

    private void publishMessage(Conversation c, ChatMessage m, Long me) {
        c.setLastMessageId(m.getId());
        c.setLastMessageAt(m.getSentAt());
        conversations.save(c);
        var event = messageData(m);
        var senderEvent = new LinkedHashMap<>(event);
        senderEvent.put("clientMessageKey", m.getClientMessageKey());
        for (var p : participants.findByConversationId(c.getId())) {
            hub.publish(p.getUserId(), "message", "message:" + m.getId(),
                    me.equals(p.getUserId()) ? senderEvent : event);
            if (!p.getUserId().equals(me)
                    && !p.isMuted()
                    && queries.existsUsersForPublishMessage(p.getUserId()))
                createNotification(
                        p.getUserId(),
                        "NEW_MESSAGE",
                        "Tin nhắn mới",
                        "Bạn có tin nhắn mới",
                        "CONVERSATION",
                        c.getId(),
                        "message:" + m.getId());
        }
    }

    private void publishSystemMessage(Conversation conversation, ChatMessage message) {
        conversation.setLastMessageId(message.getId());
        conversation.setLastMessageAt(message.getSentAt());
        conversations.save(conversation);
        for (ConversationParticipant participant : participants.findByConversationId(conversation.getId())) {
            hub.publish(
                    participant.getUserId(),
                    "message",
                    "message:" + message.getId(),
                    messageData(message));
        }
    }

    private Conversation newConversation(String type, Long room, Long post, Long request) {
        Conversation c = new Conversation();
        c.setType(type);
        c.setRoomId(room);
        c.setPostId(post);
        c.setRoommateRequestId(request);
        return c;
    }

    private void ensureParticipant(Long cid, Long uid) {
        queries.insertConversationParticipantsForEnsureParticipant(cid, uid);
    }

    private Conversation member(Long id, Long uid) {
        Conversation c =
                conversations.findById(id).orElseThrow(() -> notFound("Không tìm thấy hội thoại"));
        var ps = participants.findByConversationId(id);
        if (!queries.existsConversationParticipantsForMember(id, uid))
            throw forbidden("Không còn là thành viên hội thoại");
        if (ps.size() != 2 || ps.stream().noneMatch(p -> p.getUserId().equals(uid)))
            throw forbidden("Hội thoại không thuộc ngữ cảnh riêng của hai bên");
        return c;
    }

    private void createNotification(
            Long uid, String type, String title, String content, String rt, Long rid, String key) {
        if (notifications.findByUserIdAndEventKey(uid, key).isPresent()) return;
        Notification n = new Notification();
        n.setUserId(uid);
        n.setType(type);
        n.setTitle(title);
        n.setContent(content);
        n.setResourceType(rt);
        n.setResourceId(rid);
        n.setEventKey(key);
        n.setCreatedAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));
        notifications.save(n);
        hub.publish(uid, "notification", String.valueOf(n.getId()), notificationData(n));
    }

    private Map<String, Object> conversationData(Conversation c, Long viewerId) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", c.getId());
        m.put("type", c.getType());
        m.put("roomId", c.getRoomId());
        m.put("postId", c.getPostId());
        m.put("roommateRequestId", c.getRoommateRequestId());
        m.put("participants", queries.findConversationParticipantsForConversation(c.getId()));
        m.putAll(conversationReadData(c.getId(), viewerId));
        var latest =
                messages.findByConversationIdOrderByEffectiveSentAtDescIdDesc(
                        c.getId(), PageRequest.of(0, 1));
        m.put("lastMessageId", latest.isEmpty() ? null : latest.get(0).getId());
        m.put("lastMessageAt", latest.isEmpty() ? null : latest.get(0).getSentAt());
        if (!latest.isEmpty()) m.put("lastMessage", messageData(latest.get(0)));
        return m;
    }

    private Map<String, Object> messageData(ChatMessage m) {
        Map<String, Object> x = new LinkedHashMap<>();
        x.put("id", m.getId());
        x.put("conversationId", m.getConversationId());
        x.put("senderId", m.getSenderId());
        x.put("type", m.getMessageType());
        x.put("content", m.getContent());
        x.put("sentAt", m.getSentAt());
        x.put("sharedPostId", m.getSharedPostId());
        x.put("fileIds", queries.findFilesForMessage(m.getId()));
        return x;
    }

    private Map<String, Object> notificationData(Notification n) {
        Map<String, Object> x = new LinkedHashMap<>();
        x.put("id", n.getId());
        x.put("type", n.getType());
        x.put("title", n.getTitle());
        x.put("content", n.getContent());
        x.put("isRead", n.isRead());
        x.put("resourceType", n.getResourceType());
        x.put("resourceId", n.getResourceId());
        x.put("createdAt", n.getCreatedAt());
        return x;
    }

    private boolean publicPost(Post p) {
        return domain.publicPost(p.getId());
    }

    private Long requiredLong(JsonNode b, String k) {
        if (b == null || !b.hasNonNull(k)) throw bad(k + " là bắt buộc");
        return InputNumbers.id(b.get(k), k);
    }

    private String text(JsonNode b, String k) {
        return b != null && b.hasNonNull(k) ? b.get(k).asText() : "";
    }

    private DomainException bad(String m) {
        return new DomainException(Failure.INVALID_INPUT, m);
    }

    private DomainException conflict(String m) {
        return new DomainException(Failure.CONFLICT, m);
    }

    private DomainException forbidden(String m) {
        return new DomainException(Failure.FORBIDDEN, m);
    }

    private DomainException notFound(String m) {
        return new DomainException(Failure.NOT_FOUND, m);
    }
}
