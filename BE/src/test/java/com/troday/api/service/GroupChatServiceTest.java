package com.troday.api.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.EntityManager;
import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import java.util.Map;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

class GroupChatServiceTest {
    private final JdbcTemplate jdbc=mock(JdbcTemplate.class);
    private final AccountService accounts=mock(AccountService.class);
    private final HttpServletRequest request=mock(HttpServletRequest.class);
    private final ObjectMapper json=new ObjectMapper();
    private final DomainSupport domain=spy(new DomainSupport(jdbc,json,mock(EntityManager.class)));
    private final RealtimeHub hub=mock(RealtimeHub.class);
    private final GroupChatService service=new GroupChatService(accounts,domain,hub);
    @BeforeEach void setup() { when(accounts.authenticatedUserId(request)).thenReturn(24L); }
    private void active(boolean value) {
        doReturn(value).when(domain).exists("SELECT group_id FROM api_chat_group_members WHERE group_id=? AND user_id=? AND status='ACTIVE'",7L,24L);
    }
    @Test void pendingOrLeftMemberCannotReadHistory() {
        active(false);
        assertThatThrownBy(()->service.detail(request,7)).isInstanceOf(ResponseStatusException.class)
            .satisfies(e->assertThat(((ResponseStatusException)e).getStatusCode().value()).isEqualTo(403));
        verifyNoInteractions(jdbc);
    }
    @Test void pendingOrLeftMemberCannotSend() throws Exception {
        active(false);
        assertThatThrownBy(()->service.send(request,7,json.readTree("{\"content\":\"hello\",\"clientKey\":\"abc\"}")))
            .isInstanceOf(ResponseStatusException.class);
        verify(jdbc,never()).update(startsWith("INSERT INTO api_chat_group_messages"),any(),any(),any(),any());
        verifyNoInteractions(hub);
    }
    @Test void activeMemberReadsOnlyGroupTables() {
        active(true);
        service.detail(request,7);
        verify(jdbc).queryForList(contains("FROM api_chat_group_messages"),eq(7L));
        verify(jdbc,never()).queryForList(contains("FROM chat_messages"),anyLong());
    }
    @Test void readCursorRejectsMessageFromAnotherGroup() throws Exception {
        active(true);
        doReturn(false).when(domain).exists("SELECT id FROM api_chat_group_messages WHERE group_id=? AND id=?",7L,99L);
        assertThatThrownBy(()->service.read(request,7,json.readTree("{\"lastReadMessageId\":99}")))
            .isInstanceOf(ResponseStatusException.class);
    }
    @Test void membershipDecisionMustBeExplicit() throws Exception {
        assertThatThrownBy(()->service.respond(request,7,json.readTree("{\"decision\":\"INVALID\"}")))
            .isInstanceOf(ResponseStatusException.class);
        verify(jdbc,never()).update(startsWith("UPDATE api_chat_group_members"),any(),any(),any());
    }
    @Test void retryingMessageDoesNotInsertOrPublishAgain() throws Exception {
        active(true);
        when(jdbc.queryForList("SELECT id,group_id,content FROM api_chat_group_messages WHERE sender_id=? AND client_key=?",24L,"abc"))
            .thenReturn(List.of(Map.of("id",100L,"group_id",7L,"content","hello")));
        var result=service.send(request,7,json.readTree("{\"content\":\"hello\",\"clientKey\":\"abc\"}"));
        assertThat(((Map<?,?>)result.data()).get("id")).isEqualTo(100L);
        verifyNoInteractions(hub);
        verify(jdbc,never()).update(startsWith("INSERT INTO api_chat_group_messages"),any(),any(),any(),any());
    }
}
