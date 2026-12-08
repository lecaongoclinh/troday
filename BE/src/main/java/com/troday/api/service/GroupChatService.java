package com.troday.api.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.troday.api.dto.ApiResponseDto;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.transaction.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;

@Service
public class GroupChatService {
    private final AccountService accounts;
    private final DomainSupport domain;
    private final RealtimeHub hub;
    public GroupChatService(AccountService accounts, DomainSupport domain, RealtimeHub hub) {
        this.accounts=accounts; this.domain=domain; this.hub=hub;
    }
    private ApiResponseDto<?> ok(Object value) { return ApiResponseDto.ok("/api/v1/chat-groups","GET",value); }
    private ResponseStatusException denied() { return new ResponseStatusException(HttpStatus.FORBIDDEN,"Bạn không phải thành viên đang hoạt động của nhóm"); }
    private ResponseStatusException bad(String message) { return new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,message); }
    private void lock(long group) { domain.jdbc.queryForList("SELECT id FROM api_chat_groups WHERE id=? FOR UPDATE",group); }
    private void member(long group,long user) {
        if(!domain.exists("SELECT group_id FROM api_chat_group_members WHERE group_id=? AND user_id=? AND status='ACTIVE'",group,user)) throw denied();
    }
    public ApiResponseDto<?> list(HttpServletRequest r) {
        long me=accounts.authenticatedUserId(r);
        return ok(domain.jdbc.queryForList("""
            SELECT g.id,g.title,g.creator_id AS creatorId,g.source_conversation_id AS sourceConversationId,
              p.room_id AS roomId,p.post_id AS postId,self.status,
              (SELECT COUNT(*) FROM api_chat_group_messages m WHERE m.group_id=g.id
                AND m.sender_id<>self.user_id AND m.id>self.last_read_message_id AND self.status='ACTIVE') AS unreadCount
            FROM api_chat_groups g JOIN api_chat_group_members self ON self.group_id=g.id
            JOIN conversations p ON p.id=g.source_conversation_id
            WHERE self.user_id=? AND self.status IN ('ACTIVE','PENDING') ORDER BY g.id DESC
            """,me));
    }
    public ApiResponseDto<?> candidates(HttpServletRequest r) {
        long me=accounts.authenticatedUserId(r);
        return ok(domain.jdbc.queryForList("""
            SELECT DISTINCT u.id,u.full_name AS fullName FROM roommate_requests r
            JOIN users u ON u.id=CASE WHEN r.sender_id=? THEN r.receiver_id ELSE r.sender_id END
            WHERE (r.sender_id=? OR r.receiver_id=?) AND r.status='ACCEPTED' AND r.ended_at IS NULL
              AND u.status='ACTIVE'
            """,me,me,me));
    }
    @Transactional public ApiResponseDto<?> create(HttpServletRequest r,JsonNode b) {
        long me=accounts.authenticatedUserId(r), source=b.path("sourceConversationId").asLong(), invitee=b.path("inviteeId").asLong();
        String title=b.path("title").asText("").strip(), key=b.path("clientKey").asText("");
        if(title.isEmpty()||title.length()>150||key.isBlank()||key.length()>36) throw bad("Nhập tên nhóm và khóa tạo nhóm hợp lệ");
        domain.jdbc.queryForList("SELECT id FROM users WHERE id=? FOR UPDATE",me);
        var old=domain.jdbc.queryForList("SELECT id,source_conversation_id,title FROM api_chat_groups WHERE creator_id=? AND client_key=?",me,key);
        if(!old.isEmpty()) {
            var row=old.get(0); long gid=((Number)row.get("id")).longValue();
            if(((Number)row.get("source_conversation_id")).longValue()!=source || !title.equals(row.get("title"))
                || !domain.exists("SELECT group_id FROM api_chat_group_members WHERE group_id=? AND user_id=?",gid,invitee)) throw bad("Khóa tạo nhóm đã được sử dụng");
            return ok(Map.of("id",gid));
        }
        var sources=domain.jdbc.queryForList("""
            SELECT c.id,p.landlord_id FROM conversations c JOIN posts p ON p.id=c.post_id
            JOIN conversation_participants cp ON cp.conversation_id=c.id AND cp.user_id=? AND cp.left_at IS NULL
            WHERE c.id=? AND c.type='ROOM_INQUIRY'
              AND (SELECT COUNT(*) FROM conversation_participants WHERE conversation_id=c.id)=2
            """,me,source);
        if(sources.isEmpty()) throw denied();
        long landlord=((Number)sources.get(0).get("landlord_id")).longValue();
        if(!domain.exists("SELECT id FROM conversation_participants WHERE conversation_id=? AND user_id=? AND left_at IS NULL",source,landlord)) throw bad("Chủ trọ đã rời hội thoại");
        if(me==landlord||invitee==me||invitee==landlord) throw bad("Người thuê cần chọn một bạn ở ghép khác");
        if(!domain.exists("""
            SELECT id FROM roommate_requests WHERE status='ACCEPTED' AND ended_at IS NULL
              AND ((sender_id=? AND receiver_id=?) OR (sender_id=? AND receiver_id=?))
            """,me,invitee,invitee,me)) throw bad("Chỉ mời bạn ở ghép đã kết nối");
        if(!domain.exists("SELECT id FROM users WHERE id=? AND status='ACTIVE'",invitee)
            || !domain.exists("SELECT id FROM users WHERE id=? AND status='ACTIVE'",landlord)) throw bad("Tài khoản không hoạt động");
        domain.jdbc.update("INSERT INTO api_chat_groups(source_conversation_id,creator_id,title,client_key) VALUES (?,?,?,?)",source,me,title,key);
        long group=domain.jdbc.queryForObject("SELECT id FROM api_chat_groups WHERE creator_id=? AND client_key=?",Long.class,me,key);
        domain.jdbc.update("INSERT INTO api_chat_group_members(group_id,user_id,status) VALUES (?,?,'ACTIVE'),(?,?,'ACTIVE'),(?,?,'PENDING')",group,me,group,landlord,group,invitee);
        domain.notifyUser(invitee,"GROUP_INVITE","CHAT_GROUP",group,"Lời mời tham gia nhóm",title,"group-invite:"+group+":"+invitee);
        domain.notifyUser(landlord,"GROUP_CREATED","CHAT_GROUP",group,"Nhóm trao đổi phòng mới",title,"group-created:"+group);
        return ok(Map.of("id",group));
    }
    @Transactional public ApiResponseDto<?> respond(HttpServletRequest r,long group,JsonNode b) {
        long me=accounts.authenticatedUserId(r); lock(group);
        String decision=b.path("decision").asText();
        if(!Set.of("ACCEPT","REJECT").contains(decision)) throw bad("Chọn ACCEPT hoặc REJECT");
        int changed=domain.jdbc.update("UPDATE api_chat_group_members SET status=? WHERE group_id=? AND user_id=? AND status='PENDING'",decision.equals("ACCEPT")?"ACTIVE":"REJECTED",group,me);
        if(changed==0) throw new ResponseStatusException(HttpStatus.CONFLICT,"Lời mời không còn chờ phản hồi");
        return ok(Map.of("updated",true));
    }
    public ApiResponseDto<?> detail(HttpServletRequest r,long group) {
        long me=accounts.authenticatedUserId(r); member(group,me);
        return ok(Map.of("members",domain.jdbc.queryForList("SELECT p.user_id AS userId,u.full_name AS fullName,p.status FROM api_chat_group_members p JOIN users u ON u.id=p.user_id WHERE p.group_id=?",group),
            "messages",domain.jdbc.queryForList("SELECT m.id,m.sender_id AS senderId,u.full_name AS senderName,m.content,m.sent_at AS sentAt FROM api_chat_group_messages m JOIN users u ON u.id=m.sender_id WHERE m.group_id=? ORDER BY m.id",group)));
    }
    @Transactional public ApiResponseDto<?> send(HttpServletRequest r,long group,JsonNode b) {
        long me=accounts.authenticatedUserId(r); lock(group); member(group,me);
        String content=b.path("content").asText("").strip(), key=b.path("clientKey").asText("");
        if(content.isEmpty()||content.length()>2000||key.isBlank()||key.length()>36) throw bad("Tin nhắn cần từ 1 đến 2000 ký tự");
        var old=domain.jdbc.queryForList("SELECT id,group_id,content FROM api_chat_group_messages WHERE sender_id=? AND client_key=?",me,key);
        if(!old.isEmpty()) {
            var row=old.get(0);
            if(((Number)row.get("group_id")).longValue()!=group||!content.equals(row.get("content"))) throw bad("Khóa tin nhắn đã sử dụng");
            return ok(Map.of("id",row.get("id")));
        }
        domain.jdbc.update("INSERT INTO api_chat_group_messages(group_id,sender_id,client_key,content,sent_at) VALUES (?,?,?,?,UTC_TIMESTAMP(6))",group,me,key,content);
        long message=domain.jdbc.queryForObject("SELECT id FROM api_chat_group_messages WHERE sender_id=? AND client_key=?",Long.class,me,key);
        for(long user:domain.jdbc.queryForList("SELECT user_id FROM api_chat_group_members WHERE group_id=? AND status='ACTIVE'",Long.class,group)) {
            hub.publish(user,"group-message","group-message:"+message,Map.of("groupId",group,"id",message));
            if(user!=me) domain.notifyUser(user,"NEW_GROUP_MESSAGE","CHAT_GROUP",group,"Tin nhắn nhóm mới","Bạn có tin nhắn trong nhóm trao đổi phòng","group-message:"+message);
        }
        return ok(Map.of("id",message));
    }
    @Transactional public ApiResponseDto<?> read(HttpServletRequest r,long group,JsonNode b) {
        long me=accounts.authenticatedUserId(r); lock(group); member(group,me);
        long last=b.path("lastReadMessageId").asLong();
        if(!domain.exists("SELECT id FROM api_chat_group_messages WHERE group_id=? AND id=?",group,last)) throw bad("Tin nhắn không thuộc nhóm");
        domain.jdbc.update("UPDATE api_chat_group_members SET last_read_message_id=GREATEST(last_read_message_id,?) WHERE group_id=? AND user_id=?",last,group,me);
        return ok(Map.of("updated",true));
    }
    @Transactional public ApiResponseDto<?> leave(HttpServletRequest r,long group) {
        long me=accounts.authenticatedUserId(r); lock(group); member(group,me);
        domain.jdbc.update("UPDATE api_chat_group_members SET status='LEFT' WHERE group_id=? AND user_id=?",group,me);
        return ok(Map.of("left",true));
    }
    public long unread(long me) {
        return domain.jdbc.queryForObject("SELECT COUNT(*) FROM api_chat_group_messages m JOIN api_chat_group_members p ON p.group_id=m.group_id WHERE p.user_id=? AND p.status='ACTIVE' AND m.sender_id<>? AND m.id>p.last_read_message_id",Long.class,me,me);
    }
}
