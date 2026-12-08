package com.troday.api.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.troday.api.entity.*;
import com.troday.api.repository.*;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Pageable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.LongStream;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

class MessageHistoryTest {
    @Test void newestPageAndOlderCursorHaveNoDuplicatesEvenWithEqualTimestamps() {
        var accounts=mock(AccountService.class);
        var conversations=mock(ConversationRepository.class);
        var participants=mock(ConversationParticipantRepository.class);
        var messages=mock(ChatMessageRepository.class);
        var jdbc=mock(JdbcTemplate.class);
        var domain=spy(new DomainSupport(jdbc,new ObjectMapper(),null));
        var service=new MessagingService(accounts,conversations,participants,messages,
                mock(NotificationRepository.class),mock(PostRepository.class),mock(RoommateRequestRepository.class));
        ReflectionTestUtils.setField(service,"domain",domain);
        var request=new MockHttpServletRequest();
        when(accounts.authenticatedUserId(request)).thenReturn(1L);
        when(conversations.findById(6L)).thenReturn(Optional.of(new Conversation()));
        var me=new ConversationParticipant();me.setUserId(1L);
        var peer=new ConversationParticipant();peer.setUserId(2L);
        when(participants.findByConversationId(6L)).thenReturn(List.of(me,peer));
        doReturn(true).when(domain).exists(anyString(),eq(6L),eq(1L));
        var time=LocalDateTime.of(2026,12,8,12,0);
        var rows=LongStream.rangeClosed(1,45).mapToObj(id->{
            var m=new ChatMessage();ReflectionTestUtils.setField(m,"id",id);
            m.setConversationId(6L);m.setSenderId(1L);m.setSentAt(time);return m;
        }).toList();
        when(messages.findById(anyLong())).thenAnswer(call -> rows.stream().filter(m -> m.getId().equals(call.getArgument(0))).findFirst());
        when(messages.history(eq(6L),any(),any(),any(Pageable.class))).thenAnswer(call -> {
            Long before=call.getArgument(2);Pageable page=call.getArgument(3);
            return rows.stream().filter(m -> before==null || m.getId()<before)
                    .sorted(Comparator.comparing(ChatMessage::getId).reversed()).limit(page.getPageSize()).toList();
        });
        Map<?,?> first=(Map<?,?>)service.messageList(request,6L).data();
        assertThat(first.get("nextCursor")).isEqualTo("26");
        assertThat(ids(first)).containsExactlyElementsOf(LongStream.rangeClosed(26,45).boxed().toList());
        request.setParameter("before","26");
        Map<?,?> second=(Map<?,?>)service.messageList(request,6L).data();
        assertThat(ids(second)).containsExactlyElementsOf(LongStream.rangeClosed(6,25).boxed().toList());
        request.setParameter("before","6");
        Map<?,?> last=(Map<?,?>)service.messageList(request,6L).data();
        assertThat(ids(last)).containsExactly(1L,2L,3L,4L,5L);
        assertThat(last.get("nextCursor")).isNull();
        assertThat(last.get("hasMore")).isEqualTo(false);
        request.setParameter("before","invalid");
        assertThatThrownBy(()->service.messageList(request,6L)).isInstanceOf(ResponseStatusException.class);
        request.setParameter("before","45");rows.get(44).setConversationId(9L);
        assertThatThrownBy(()->service.messageList(request,6L)).isInstanceOf(ResponseStatusException.class);
    }
    private List<Long> ids(Map<?,?> page) {
        return ((List<?>)page.get("items")).stream().map(row -> (Long)((Map<?,?>)row).get("id")).toList();
    }
}
