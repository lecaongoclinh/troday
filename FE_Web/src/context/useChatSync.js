import { useCallback, useEffect, useRef } from 'react';
import { allPages, conversationData, id, list, messageData, personData, request, send } from '../data/api';
import { chatMessageUnread, chatUnreadCount, compareChatRecency, mergeChatMessages } from '../../../shared/api/chat.ts';

function append(conversation, messages) {
  const rows = mergeChatMessages(conversation.messages, messages);
  const lastMessage = rows.at(-1);
  return { ...conversation, messages: rows, history: { ...conversation.history, messages: rows },
    lastMessage, lastMessageId: lastMessage.id, lastMessageAt: lastMessage.sentAt };
}

function receive(data, conversationId, raw, me) {
  const chat = data.conversations.find(c => c.id === conversationId);
  if (!chat || chat.messages.some(m => m.id === id(raw.id))) return data;
  const message = messageData(raw, chat.roomId);
  const latest = { lastMessage: message, lastMessageId: message.id, lastMessageAt: message.sentAt };
  if (!chat.history && compareChatRecency(latest, chat) <= 0) return data;
  const unread = Number(chatMessageUnread(message, chat, me));
  const updated = chat.history ? append(chat, [message]) : { ...chat, ...latest };
  updated.unreadCount = chatUnreadCount(chat.unreadCount) + unread;
  return { ...data, messagesUnread: chatUnreadCount(data.messagesUnread) + unread,
    conversations: data.conversations.map(c => c === chat ? updated : c) };
}

// Recover missed events without replacing the open thread or its older pages.
async function catchUp(chat, signal) {
  const rows = [];
  let after = chat.messages.at(-1)?.id;
  while (!signal.aborted) {
    const query = new URLSearchParams({ limit: 100, ...(after && { after }) });
    const page = list(await request('/conversations/' + chat.id + '/messages?' + query, { signal }));
    rows.push(...page.map(m => messageData(m, chat.roomId)));
    const next = id(page.at(-1)?.id);
    if (page.length < 100 || !after || next === after) break;
    after = next;
  }
  return rows;
}

export function useChatSync(data, setData, route, me) {
  const current = useRef(null);
  const inFlight = useRef(null);
  const confirmations = useRef(new Map());
  useEffect(() => () => {
    inFlight.current?.abort();
    inFlight.current = null;
  }, [route, me]);

  async function recover() {
    if (route.view !== 'chats' || inFlight.current) return;
    const controller = new AbortController();
    inFlight.current = controller;
    const { signal } = controller;
    try {
      const [summary, counts] = await Promise.all([
        allPages('/conversations', { signal }), request('/me/notification-counts', { signal }),
      ]);
      const profiles = {}, missed = new Map();
      const conversations = await Promise.all(list(summary).map(async raw => {
        const chat = conversationData(raw);
        const previous = data.conversations.find(c => c.id === chat.id);
        for (const p of chat.participants || []) {
          if (p.fullName && !data.profiles[p.userId]) profiles[p.userId] = personData({ ...p, id: p.userId });
        }
        if (!previous?.history || chat.users.length !== 2 || !chat.users.includes(me)) return chat;
        const latestId = id(chat.lastMessageId ?? chat.lastMessage?.id);
        const extra = latestId && previous.messages.at(-1)?.id !== latestId ? await catchUp(previous, signal) : [];
        if (extra.length) missed.set(chat.id, extra);
        const updated = extra.length ? append(previous, extra) : previous;
        return { ...chat, messages: updated.messages, history: updated.history };
      }));
      if (!signal.aborted) setData(prev => {
        // Keep newer SSE events and read cursors even if the gap fills later.
        if (prev.conversations !== data.conversations) {
          let merged = prev;
          for (const [target, rows] of missed) {
            for (const row of rows) merged = receive(merged, target, row, me);
          }
          return merged;
        }
        return { ...prev, conversations, profiles: { ...prev.profiles, ...profiles },
          messagesUnread: chatUnreadCount(counts.messagesUnread), notificationsUnread: chatUnreadCount(counts.notificationsUnread) };
      });
    } catch { /* Keep the visible messages and retry on the next poll. */ }
    finally { if (inFlight.current === controller) inFlight.current = null; }
  }

  function event(type, raw) {
    if (type === 'message' && id(raw?.senderId) === me && confirmations.current.has(raw.clientMessageKey)) {
      confirmations.current.get(raw.clientMessageKey)(raw);
      return true;
    }
    if (route.view !== 'chats') return false;
    if (type === 'notification' && raw?.type === 'NEW_MESSAGE') {
      setData(prev => ({ ...prev, notificationsUnread: chatUnreadCount(prev.notificationsUnread) + 1 }));
      return true;
    }
    if (type !== 'message') return false;
    const target = id(raw?.conversationId);
    if (!raw?.id || !data.conversations.some(c => c.id === target)) void recover();
    else setData(prev => receive(prev, target, raw, me));
    return true;
  }

  async function sendText(target, text, key) {
    // Both the POST and the sender's SSE echo confirm the same committed row.
    const echo = new Promise(resolve => confirmations.current.set(key, resolve));
    try {
      const post = send('/conversations/' + target + '/messages', { type: 'TEXT', content: text, clientMessageKey: key });
      const message = await Promise.race([echo, post.then(result => result?.message)]);
      if (!message?.id || id(message.senderId) !== me || (message.conversationId != null && id(message.conversationId) !== target))
        throw new Error('Chưa xác nhận được tin nhắn.');
      if (current.current.me === me && current.current.active) setData(prev => receive(prev, target, message, me));
      return message;
    } finally {
      confirmations.current.delete(key);
    }
  }

  const markRead = useCallback(async (target, lastReadMessageId) => {
    const read = await request('/conversations/' + target + '/read-state', { method: 'PUT', body: { lastReadMessageId } });
    if (current.current.me !== me || !current.current.active) return;
    setData(prev => {
      const chat = prev.conversations.find(c => c.id === target);
      if (!chat || !read || chat.messages.findLast(m => m.senderId !== me)?.id !== lastReadMessageId) return prev;
      const unread = chatUnreadCount(read.unreadCount);
      return { ...prev, messagesUnread: Math.max(0, chatUnreadCount(prev.messagesUnread) - chatUnreadCount(chat.unreadCount) + unread),
        conversations: prev.conversations.map(c => c === chat ? { ...c, ...read, unreadCount: unread } : c) };
    });
  }, [me, setData]);

  current.current = { me, active: route.view === 'chats', recover, event, sendText, markRead };
  return current;
}
