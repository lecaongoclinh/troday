package com.troday.api;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.troday.api.dto.Actor;
import com.troday.api.dto.OperationContext;
import com.troday.api.entity.ChatMessage;
import com.troday.api.entity.Conversation;
import com.troday.api.entity.ConversationParticipant;
import com.troday.api.exception.DomainException;
import com.troday.api.realtime.RealtimePublisher;
import com.troday.api.repository.*;
import com.troday.api.repository.jdbc.MessagingQueries;
import com.troday.api.service.MessagingService;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageRequest;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class MessagingServiceTest {
    private final OperationContext request = new OperationContext(new Actor(1L, 1L, false), Map.of(), null);
    private final ChatMessageRepository messages = mock(ChatMessageRepository.class);
    private final RealtimePublisher events = mock(RealtimePublisher.class);
    private final MessagingService service;

    MessagingServiceTest() {
        ConversationRepository conversations = mock(ConversationRepository.class);
        ConversationParticipantRepository members = mock(ConversationParticipantRepository.class);
        MessagingQueries queries = mock(MessagingQueries.class);
        Conversation chat = mock(Conversation.class);
        when(chat.getId()).thenReturn(5L);
        when(conversations.findById(5L)).thenReturn(Optional.of(chat));
        var sender = new ConversationParticipant();
        sender.setUserId(1L);
        var receiver = new ConversationParticipant();
        receiver.setUserId(2L);
        when(members.findByConversationId(5L)).thenReturn(List.of(sender, receiver));
        when(queries.existsConversationParticipantsForMember(5L, 1L)).thenReturn(true);
        when(queries.existsUsersForEnsureCanSend(anyLong())).thenReturn(true);
        service = new MessagingService(conversations, members, messages, null, null, null, queries, null, events, null);
    }

    @Test
    void routesEventsToTheConversationAndEchoesTheKeyOnlyToTheSender() {
        when(messages.saveAndFlush(any(ChatMessage.class))).thenAnswer(call -> call.getArgument(0));
        service.sendMessage(request, 5L, new ObjectMapper().createObjectNode()
                .put("type", "TEXT").put("content", "hello").put("clientMessageKey", "key"));
        verify(events).publish(eq(1L), eq("message"), anyString(), argThat(value ->
                value instanceof Map<?, ?> m && Long.valueOf(5).equals(m.get("conversationId"))
                        && "key".equals(m.get("clientMessageKey"))));
        verify(events).publish(eq(2L), eq("message"), anyString(), argThat(value ->
                value instanceof Map<?, ?> m && Long.valueOf(5).equals(m.get("conversationId"))
                        && !m.containsKey("clientMessageKey")));
    }

    @Test
    void readsOnlyMessagesAfterTheCursorInAscendingOrder() {
        var cursor = new ChatMessage();
        cursor.setSentAt(LocalDateTime.now());
        var next = new ChatMessage();
        next.setContent("first");
        var last = new ChatMessage();
        last.setContent("second");
        when(messages.findByConversationIdAndId(5L, 42L)).thenReturn(Optional.of(cursor));
        when(messages.findNewerMessages(5L, cursor.getSentAt(), 42L, PageRequest.of(0, 2)))
                .thenReturn(List.of(next, last));
        var query = request.withParameter("after", "42").withParameter("limit", "2");
        var rows = service.messageList(query, 5L);
        assertEquals("first", ((Map<?, ?>) rows.get(0)).get("content"));
        assertEquals("second", ((Map<?, ?>) rows.get(1)).get("content"));
        assertThrows(DomainException.class, () -> service.messageList(query.withParameter("before", "40"), 5L));
        assertThrows(DomainException.class, () -> service.messageList(query.withParameter("after", "19"), 5L));
    }
}
