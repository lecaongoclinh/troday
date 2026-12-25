import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Client } from '@stomp/stompjs';
import { ChatSocket } from '../../../shared/api/chatSocket.ts';
import { allPages, conversationData, id, list, messageData, personData, request, send } from '../data/api';
import { chatMessageUnread, chatUnreadCount, compareChatRecency, mergeChatMessages, withReadReceipt } from '../../../shared/api/chat.ts';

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

export function useChatSync(data, setData, route, me, token) {
  const current = useRef(null);
  const socket = useMemo(() => new ChatSocket(), [token]);
  const inFlight = useRef(null);
  const needsRecovery = useRef(false);
  const confirmations = useRef(new Map());
  useEffect(() => {
    if (!token) return;
    const base = new URL(import.meta.env.VITE_API_BASE_URL || '/api/v1', window.location.origin);
    const off = socket.listen((type, payload) => {
      if (type === 'connected') void current.current.recover();
      if (type === 'message' || type === 'read') current.current.event(type, payload);
    });
    socket.connect(base.href, token, options => new Client(options));
    return () => { off(); socket.close(true); confirmations.current.clear(); };
  }, [socket, token]);
  useEffect(() => () => {
    inFlight.current?.abort();
    inFlight.current = null;
  }, [route, me]);

  async function recover() {
    if (route.view !== 'chats') return;
    if (inFlight.current) { needsRecovery.current = true; return; }
    needsRecovery.current = false;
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
        // Keep live events and read cursors even if the gap fills later.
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
    } catch { if (!signal.aborted) needsRecovery.current = true; }
    finally { if (inFlight.current === controller) inFlight.current = null; }
  }

  function event(type, raw) {
    if (type === 'message' && id(raw?.senderId) === me && confirmations.current.has(raw.clientMessageKey)) {
      confirmations.current.get(raw.clientMessageKey)(raw);
      return true;
    }
    if (type === 'read') {
      setData(prev => {
        const old = prev.conversations.find(c => c.id === raw.conversationId);
        if (!old) return prev;
        const updated = withReadReceipt(old, raw, me);
        if (updated === old) return prev;
        return { ...prev, messagesUnread: Math.max(0, chatUnreadCount(prev.messagesUnread)
          + chatUnreadCount(updated.unreadCount) - chatUnreadCount(old.unreadCount)),
          conversations: prev.conversations.map(c => c === old ? updated : c) };
      });
      return true;
    }
    if (type === 'notification' && raw?.type === 'NEW_MESSAGE' && route.view === 'chats') {
      setData(prev => ({ ...prev, notificationsUnread: chatUnreadCount(prev.notificationsUnread) + 1 }));
      return true;
    }
    if (type !== 'message') return false;
    const target = id(raw?.conversationId);
    if (!raw?.id || !data.conversations.some(c => c.id === target)) {
      if (route.view === 'chats') void recover();
      else if (id(raw?.senderId) !== me) setData(prev => ({ ...prev, messagesUnread: chatUnreadCount(prev.messagesUnread) + 1 }));
    }
    else setData(prev => receive(prev, target, raw, me));
    return true;
  }

  async function sendText(target, text, key) {
    // A private echo, command acknowledgement or REST retry confirms the same row.
    const echo = new Promise(resolve => confirmations.current.set(key, resolve));
    try {
      const body = { type: 'TEXT', content: text, clientMessageKey: key };
      const reply = socket.request('send', target, body).then(result => {
        if (result) return result.message;
        if (current.current.socket !== socket || !confirmations.current.has(key)) return;
        return send('/conversations/' + target + '/messages', body).then(res => res?.message);
      });
      const message = await Promise.race([echo, reply]);
      if (!message?.id || id(message.senderId) !== me || (message.conversationId != null && id(message.conversationId) !== target))
        throw new Error('Chưa xác nhận được tin nhắn.');
      if (current.current.me === me && current.current.active) setData(prev => receive(prev, target, message, me));
      return message;
    } finally {
      confirmations.current.delete(key);
    }
  }

  const markRead = useCallback(async (target, lastReadMessageId) => {
    const body = { lastReadMessageId };
    const reply = await socket.request('read', target, body);
    if (current.current.socket !== socket) return;
    const read = reply ?? await request('/conversations/' + target + '/read-state', { method: 'PUT', body });
    if (current.current.me !== me || !current.current.active) return;
    setData(prev => {
      const chat = prev.conversations.find(c => c.id === target);
      if (!chat || !read || chat.messages.findLast(m => m.senderId !== me)?.id !== lastReadMessageId) return prev;
      const unread = chatUnreadCount(read.unreadCount);
      return { ...prev, messagesUnread: Math.max(0, chatUnreadCount(prev.messagesUnread) - chatUnreadCount(chat.unreadCount) + unread),
        conversations: prev.conversations.map(c => c === chat ? { ...c, ...read, unreadCount: unread } : c) };
    });
  }, [me, setData, socket]);

  current.current = { socket, me, active: route.view === 'chats', needsRecovery, recover, event, sendText, markRead };
  return current;
}
