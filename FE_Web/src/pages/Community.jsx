import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import ChatRoomPicker from '../components/ChatRoomPicker';
import OccupantJoinRequests from '../components/OccupantJoinRequests';
import { RoommateCard, RoommateDeck, RoommateSwipeGuide } from '../components/RoommateDeck';
import { chatHistoryPage, chatMessagesPath, postData, request, roomData, send } from '../data/api';
import { chatMessageUnread, chatPartner, chatTimeline, chatUnreadCount, groupChatConversations, mergeChatMessages, readByPartner, refreshChatPage } from '../../../shared/api/chat.ts';
import { personalGenderChoices } from '../../../shared/api/roommate-profile.ts';
import { ROLES } from '../data/navigation';
import { asset, dateLabel, shortMoney } from '../data/selectors';
import { Avatar, Badge, Button, Empty, Field, Icon, PageHeader, Section, Tabs } from '../components/ui';
import { ViewingActions, ViewingProposalActions } from './Rentals';

export function Chats() {
  const { data, route, role, me, person, room, house, navigate, chat, run, openDialog, drafts, setDrafts } = useApp();
  const logRef = useRef();
  const olderRequest = useRef(null), anchor = useRef(null), touchStart = useRef(null);
  const followingLatest = useRef(true), openedThread = useRef(null);
  const readMessages = useRef(new Map());
  const [readingLatest, setReadingLatest] = useState(true);
  const [history, setHistory] = useState({ key: null, pages: {}, posts: {} });
  const [loadingOlder, setLoadingOlder] = useState(false), [olderError, setOlderError] = useState('');
  const [query, setQuery] = useState('');
  const [sending, setSending] = useState(null), sendKeys = useRef(new Map());
  const visible = data.conversations.filter(c => c.users.includes(me));
  const contacts = groupChatConversations(visible, me);
  const group = contacts.find(contact => contact.conversations.some(c => c.id === route.id)) || contacts[0];
  const conversations = group?.conversations || [];
  const current = conversations.find(c => c.id === route.id) || conversations[0];
  const peer = current?.users.find(id => id !== me);
  const twoParty = Boolean(current && chatPartner(current, me));
  const [presence, setPresence] = useState({});
  useEffect(() => {
    if (twoParty && peer) return chat.socket.watch(current.id, peer, setPresence);
  }, [chat.socket, current?.id, peer, twoParty]);
  const inquiry = current?.type === 'ROOM_INQUIRY' && twoParty;
  const roomInfo = c => {
    const roomContext = c.roomId ? room(c.roomId) : null;
    const post = data.posts.find(p => p.id === c.postId && p.roomId === c.roomId);
    const code = roomContext?.code || c.roomCode || (c.roomId && '#' + c.roomId);
    const home = house(roomContext?.houseId || post?.houseId);
    const name = home?.name || post?.house?.name || c.houseName;
    const address = home?.address || post?.house?.address || c.houseAddress || 'Chưa cập nhật địa chỉ';
    const description = post?.title || (roomContext?.title !== code ? roomContext?.title : '');
    const title = [name, code && 'Phòng ' + code, description].filter(Boolean).join(' · ');
    return { roomContext, post, name: name || 'Nhà trọ', code, address, photo: post?.photo || roomContext?.photo,
      title: title || 'Phòng đã trao đổi' };
  };
  const rooms = conversations.map(c => c.type === 'ROOMMATE'
    ? { id: c.id, name: 'Trao đổi ở ghép', roommate: true }
    : { id: c.id, ...roomInfo(c) });
  const { roomContext, post } = inquiry ? rooms.find(item => item.id === current.id) : {};
  const canView = post?.public && roomContext?.status === 'AVAILABLE';
  const peerRole = c => c.type === 'ROOMMATE' ? 'Bạn ở ghép' : role === 'landlord' ? 'Người thuê' : 'Chủ trọ';
  const historyKey = group?.key;
  const savedHistory = history.key === historyKey ? history : null;
  const pageFor = c => savedHistory?.pages[c.id] ?? c.history;
  const timeline = twoParty ? chatTimeline(conversations, c => pageFor(c)?.messages ?? c.messages) : [];
  const lastMessageId = timeline.at(-1)?.messages.at(-1)?.id;
  const pending = conversations.some(c => c.id === sending?.target) ? sending : null;
  const hasOlder = twoParty && conversations.some(c => pageFor(c)?.before);
  const emptyThread = twoParty && !pending && conversations.every(c => pageFor(c)?.messages.length === 0);
  const readState = JSON.stringify(twoParty ? conversations.flatMap(c => {
    const last = c.messages.findLast(message => message.senderId !== me
      && (c.lastReadAt === undefined || chatMessageUnread(message, c, me)));
    return last?.id ? [[c.id, last.id]] : [];
  }) : []);
  const threadOpen = Boolean(route.id);
  useEffect(() => {
    anchor.current = null;
    setLoadingOlder(false);
    setOlderError('');
    return () => {
      olderRequest.current?.abort();
      olderRequest.current = null;
    };
  }, [historyKey]);
  useLayoutEffect(() => {
    if (!historyKey) return;
    setHistory(previous => {
      const sameGroup = previous.key === historyKey;
      const pages = sameGroup ? { ...previous.pages } : {};
      for (const conversation of data.conversations) {
        if (conversation.history) {
          pages[conversation.id] = refreshChatPage(pages[conversation.id], conversation.history);
        }
      }
      return { key: historyKey, pages, posts: sameGroup ? previous.posts : {} };
    });
  }, [data.conversations, historyKey]);
  useEffect(() => {
    const markRead = async () => {
      if (!readingLatest || document.hidden || (!threadOpen && window.matchMedia('(max-width: 650px)').matches)
        || !logRef.current?.getClientRects().length) return;
      const pending = JSON.parse(readState).filter(([conversationId, lastReadMessageId]) =>
        readMessages.current.get(conversationId) !== lastReadMessageId);
      if (!pending.length) return;
      await Promise.allSettled(pending.map(async ([conversationId, lastReadMessageId]) => {
        readMessages.current.set(conversationId, lastReadMessageId);
        try {
          await chat.markRead(conversationId, lastReadMessageId);
        } catch (error) {
          if (readMessages.current.get(conversationId) === lastReadMessageId) readMessages.current.delete(conversationId);
          throw error;
        }
      }));
    };
    void markRead();
    document.addEventListener('visibilitychange', markRead);
    return () => document.removeEventListener('visibilitychange', markRead);
  }, [readState, readingLatest, threadOpen, chat.markRead]);
  useLayoutEffect(() => {
    const log = logRef.current;
    if (!log?.getClientRects().length) {
      openedThread.current = null;
      return;
    }
    const opening = openedThread.current !== historyKey;
    openedThread.current = historyKey;
    if (anchor.current?.key === historyKey) {
      const { id, offset } = anchor.current;
      const row = log.querySelector(`[data-chat-message="${CSS.escape(id)}"]`);
      if (row) log.scrollTop += row.getBoundingClientRect().top - log.getBoundingClientRect().top - offset;
      anchor.current = null;
    } else if (opening || followingLatest.current) {
      followingLatest.current = true;
      log.scrollTop = log.scrollHeight;
      setReadingLatest(true);
    }
  }, [historyKey, history, lastMessageId, threadOpen, pending]);
  useLayoutEffect(() => {
    const log = logRef.current;
    if (!log) return;
    // Opening the pinned panel resizes the log without adding messages.
    const observer = new ResizeObserver(() => {
      if (followingLatest.current) log.scrollTop = log.scrollHeight;
    });
    observer.observe(log);
    return () => observer.disconnect();
  }, [historyKey]);

  const loadOlder = async () => {
    if (!hasOlder || olderRequest.current) return;
    const controller = new AbortController();
    olderRequest.current = controller;
    setLoadingOlder(true);
    setOlderError('');
    try {
      const pages = await Promise.all(conversations.filter(c => pageFor(c)?.before).map(async c => {
        const before = pageFor(c).before;
        const rows = await request(chatMessagesPath(c.id, before), { signal: controller.signal });
        return { id: c.id, before, page: chatHistoryPage(rows, c, before) };
      }));
      const postIds = new Set(pages.flatMap(({ page }) => page.messages.map(m => m.sharedPostId).filter(Boolean)));
      const posts = await Promise.all([...postIds].filter(id => !savedHistory?.posts[id] && !data.posts.some(p => p.id === id)).map(async id => {
        const post = await request(`/posts/${id}`, { signal: controller.signal }).catch(() => null);
        return [id, post];
      }));
      if (controller.signal.aborted) return;
      const log = logRef.current;
      if (log) {
        const top = log.getBoundingClientRect().top;
        const row = [...log.querySelectorAll('[data-chat-message]')].find(el => el.getBoundingClientRect().bottom > top);
        if (row) anchor.current = { key: historyKey, id: row.dataset.chatMessage, offset: row.getBoundingClientRect().top - top };
      }
      followingLatest.current = false;
      setReadingLatest(false);
      setHistory(previous => {
        if (previous.key !== historyKey) return previous;
        const merged = { ...previous.pages };
        for (const { id, before, page } of pages) {
          const current = merged[id];
          if (current?.before === before) {
            merged[id] = { messages: mergeChatMessages(page.messages, current.messages), before: page.before };
          }
        }
        return { ...previous, pages: merged, posts: { ...previous.posts, ...Object.fromEntries(posts) } };
      });
    } catch {
      if (!controller.signal.aborted) setOlderError('Chưa tải được tin nhắn cũ.');
    } finally {
      if (olderRequest.current === controller) {
        olderRequest.current = null;
        setLoadingOlder(false);
      }
    }
  };

  const sendMessage = async e => {
    e.preventDefault();
    const draft = drafts[current?.id];
    const text = draft?.trim();
    if (!text || !current || sending || !twoParty) return;
    chat.socket.typing(current.id, false);
    let attempt = sendKeys.current.get(current.id);
    if (attempt?.text !== text) {
      attempt = { target: current.id, text, key: crypto.randomUUID() };
      sendKeys.current.set(current.id, attempt);
    }
    followingLatest.current = true;
    setSending(attempt);
    setDrafts(prev => ({ ...prev, [current.id]: '' }));
    const result = await run(() => chat.sendText(current.id, text, attempt.key), '');
    if (result) sendKeys.current.delete(current.id);
    else setDrafts(prev => Object.hasOwn(prev, current.id)
      ? { ...prev, [current.id]: prev[current.id] ? draft + '\n' + prev[current.id] : draft } : prev);
    setSending(null);
  };
  return <>
    <h1 className="sr-only">Tin nhắn</h1>
    <div className={`chat-shell ${route.id ? 'thread-open' : ''}`}>
      <aside className="chat-contacts">
        <div className="chat-contact-head">
          <strong>Hội thoại</strong>
          <label className="chat-search"><Icon name="search" /><input type="search" aria-label="Tìm người đang chat" placeholder="Tìm người đang chat" value={query} onChange={e => setQuery(e.target.value)} /></label>
        </div>
        <div className="contact-list">
          {contacts.map(contact => {
            const c = contact.conversations[0];
            const other = c.users.find(id => id !== me), recent = c.messages.at(-1) ?? c.lastMessage;
            const unread = contact.conversations.reduce((sum, conversation) => sum + chatUnreadCount(conversation.unreadCount), 0);
            const name = person(other).name;
            if (!name.toLocaleLowerCase('vi').includes(query.trim().toLocaleLowerCase('vi'))) return null;
            const listing = data.posts.find(p => p.id === c.postId);
            return <button type="button" key={contact.key} className={`contact ${group?.key === contact.key ? 'active' : ''}${unread ? ' contact-unread' : ''}`} onClick={() => navigate('chats', group?.key === contact.key ? current.id : c.id)}>
              <Avatar id={other} /><span className="contact-copy"><strong className="contact-name">{name}</strong>
                <small>{peerRole(c)}</small>
                <span className="contact-preview">{recent?.sharedPostId ? 'Đã chia sẻ tin phòng' : recent?.text || recent?.content || listing?.title || 'Bắt đầu cuộc trò chuyện'}</span>
              </span><span className="contact-status">
                <small className="contact-time">{recent?.time ?? recent?.sentAt?.slice(11, 16)}</small>
                {unread > 0 && <span className="chat-unread-dot" role="img" aria-label={`${unread} tin chưa đọc`} />}
              </span>
            </button>;
          })}
          {!contacts.length && <Empty title="Chưa có cuộc trò chuyện">Mở tin phòng và nhắn tin với chủ trọ.</Empty>}
        </div>
      </aside>
      {current ? <section className={`chat-pane${emptyThread ? ' chat-pane-empty' : ''}`} aria-label={`Hội thoại với ${person(peer).name}`}>
        <div className="chat-pane-head">
          <Button className="mobile-back" icon="arrow-left" aria-label="Danh sách tin nhắn" onClick={() => navigate('chats')} />
          <Avatar id={peer} />
          <div className="chat-person-name"><strong>{person(peer).name}</strong><small>{peerRole(current)}{roomContext?.code ? ` · ${roomContext.code}` : ''}
            {presence.typing ? ' · Đang nhập…' : presence.online != null && (presence.online ? ' · Trực tuyến' : ' · Ngoại tuyến')}</small></div>
          {emptyThread && <Button variant="small" aria-label="Tải lại tin nhắn" icon="refresh-cw" onClick={chat.recover} />}
          <Button variant="small" aria-label="Cài đặt thông báo hội thoại" icon="bell" onClick={() => openDialog('chat-settings', { id: current.id })} />
          {canView && <Button variant="small" icon="calendar-plus" onClick={() => openDialog('viewing', { conversationId: current.id })}>{role === 'landlord' ? 'Hẹn xem' : 'Đề nghị lịch xem'}</Button>}
        </div>
        {inquiry && <ChatViewings key={current.id} conversation={current} post={post} />}
        <div className="chat-pane-body" ref={logRef} role="log" aria-label="Nội dung tin nhắn" aria-live="polite"
          onScroll={({ currentTarget: log }) => {
            followingLatest.current = log.scrollHeight - log.clientHeight - log.scrollTop < 96;
            setReadingLatest(followingLatest.current);
            if (!followingLatest.current && log.scrollTop <= 4 && !olderError) void loadOlder();
          }}
          onWheel={event => { if (event.deltaY < 0 && event.currentTarget.scrollTop <= 4 && !olderError) void loadOlder(); }}
          onTouchStart={event => { touchStart.current = event.currentTarget.scrollTop <= 4 ? event.touches[0]?.clientY : null; }}
          onTouchEnd={event => {
            if (touchStart.current != null && event.changedTouches[0]?.clientY - touchStart.current > 42 && !olderError) void loadOlder();
            touchStart.current = null;
          }}>
          {twoParty ? <>
            {(hasOlder || loadingOlder || olderError) && <div className="chat-history-controls">
              {loadingOlder ? <span role="status" aria-label="Đang tải tin nhắn cũ" className="chat-history-spinner" />
                : <><button type="button" onClick={loadOlder}>{olderError ? 'Thử lại' : 'Tải tin nhắn cũ hơn'}</button>
                  {olderError && <p role="alert">{olderError}</p>}</>}
            </div>}
            {timeline.map(({ conversation, messages }) => {
              const info = rooms.find(item => item.id === conversation.id);
              const detail = info.post ? ['detail', info.post.id] : info.roomContext ? ['room-detail', info.roomContext.id] : null;
              const photo = info.photo;
              const price = info.post?.price || info.roomContext?.price;
              return <div key={`${conversation.id}:${messages[0]?.id ?? 'empty'}`}>
                {conversation.type === 'ROOM_INQUIRY' ? <button type="button" className="shared-post-card chat-room-event" disabled={!detail} onClick={() => { if (detail) navigate(...detail); }}>
                  {photo ? <img src={asset(photo)} alt="" /> : <Icon name="building-2" />}<span><strong>{info.title}</strong>{price > 0 && <small>{shortMoney(price)} / tháng</small>}</span>
                </button> : <p className="chat-connection-note">{emptyThread ? 'Hai bạn đã kết nối để trao đổi về việc ở ghép.' : 'Trao đổi ở ghép'}</p>}
                {messages.map((m, index) => <div key={m.id} data-chat-message={m.id}>
                  {m.sentAt && m.sentAt.slice(0, 10) !== messages[index - 1]?.sentAt?.slice(0, 10) && <div className="chat-day-divider">{dateLabel(m.sentAt)}</div>}
                  <div className={`message-row${m.type === 'SYSTEM' ? ' system' : m.senderId === me ? ' mine' : ''}${chatMessageUnread(m, conversation, me) ? ' message-unread' : ''}`}>
                    {m.type !== 'SYSTEM' && m.senderId !== me && <Avatar id={m.senderId} />}
                    <div className="message-bubble">
                      {m.sharedPostId && <SharedPost id={m.sharedPostId} olderPost={savedHistory?.posts[m.sharedPostId]} />}
                      {m.text && <div className="message-text">{m.text}</div>}
                      <small className="message-meta">{m.time}{m.id === lastMessageId && m.senderId === me &&
                        (readByPartner(m, conversation, me) ? ' · Đã xem' : ' · Đã gửi')}</small>
                    </div>
                    {chatMessageUnread(m, conversation, me) && <span className="chat-unread-dot" role="img" aria-label="Chưa đọc" />}
                  </div>
                </div>)}
              </div>;
            })}
            {pending && <div className="message-row mine" data-chat-pending>
              <div className="message-bubble">
                <div className="message-text">{pending.text}</div>
                <small className="message-meta" role="status">Đang gửi…</small>
              </div>
            </div>}
            {emptyThread && <div className="chat-empty-state">
              <span><Icon name="message-circle" /></span>
              <h2>Bắt đầu cuộc trò chuyện</h2>
              <p>Gửi lời chào để bắt đầu trao đổi.</p>
            </div>}
          </> : <Empty title="Hội thoại cần kiểm tra quyền truy cập">Chưa thể hiển thị nội dung của cuộc trò chuyện này.</Empty>}
        </div>
        <form className="chat-composer" aria-label="Soạn tin nhắn" onSubmit={sendMessage}>
          {twoParty && <ChatRoomPicker key={current.id} items={rooms} currentId={current.id}
            disabled={!!sending} onSelect={id => navigate('chats', id)} />}
          <div className="chat-compose-row">
            <textarea name="message" aria-label="Nhập tin nhắn" placeholder={emptyThread ? 'Viết lời nhắn của bạn…' : 'Nhập tin nhắn...'} rows={1} maxLength={2000}
              value={drafts[current.id] || ''} onChange={e => {
                const value = e.target.value;
                chat.socket.typing(current.id, Boolean(value.trim()));
                setDrafts(prev => ({ ...prev, [current.id]: value }));
              }} onBlur={() => chat.socket.typing(current.id, false)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); sendMessage(e); } }} />
            <Button type="submit" variant="primary" icon="send" aria-label="Gửi tin nhắn" disabled={!!sending || !twoParty || !drafts[current.id]?.trim()}>{emptyThread && 'Gửi tin nhắn'}</Button>
          </div>
          <small className="composer-help">Enter để gửi · Shift + Enter để xuống dòng</small>
        </form>
      </section> : <Empty title="Chọn một cuộc trò chuyện" />}
    </div>
  </>;
}

function ChatViewings({ conversation, post }) {
  const { data, room, house, navigate } = useApp();
  const [expanded, setExpanded] = useState(false);
  const belongs = item => item.conversationId === conversation.id && item.roomId === conversation.roomId;
  const viewings = data.viewings.filter(belongs);
  const proposals = data.viewingProposals.filter(belongs);
  const count = viewings.length + proposals.length;
  if (!count) return null;

  const pending = proposals.filter(v => v.status === 'PENDING');
  const next = viewings.find(v => v.status === 'SCHEDULED') ?? pending[0]
    ?? [...viewings, ...proposals].reduce((a, b) => a.date + a.time >= b.date + b.time ? a : b);
  const isProposal = proposals.includes(next);
  const sections = [
    { title: 'Lịch xem phòng', rows: viewings, proposal: false },
    { title: 'Đề nghị lịch xem', rows: proposals, proposal: true },
  ];
  if (isProposal) sections.reverse();
  const r = room(conversation.roomId), address = house(r?.houseId)?.address;
  const roomCode = r?.code || conversation.roomId;
  const proposalLabels = { PENDING: 'Chờ duyệt', ACCEPTED: 'Đã chấp nhận', EXPIRED: 'Đã hết hạn' };
  return <div className="chat-viewing-bar">
    <button type="button" className="chat-viewing-toggle" aria-expanded={expanded} aria-controls="chat-viewing-details"
      onClick={() => setExpanded(open => !open)}>
      <Icon name="pin" />
      <span className="chat-viewing-summary">
        <strong>{viewings.length ? 'Lịch xem phòng' : 'Đề nghị lịch xem'}{count > 1 && ` (${count})`}</strong>
        <span>{roomCode} · {dateLabel(next.date)} · {next.time}</span>
      </span>
      <Badge status={next.status}>{isProposal && proposalLabels[next.status]}</Badge>
      <span className="sr-only">{expanded ? 'Thu gọn lịch xem phòng' : 'Mở rộng lịch xem phòng'}</span>
      <Icon name="chevron-down" className="chat-viewing-chevron" />
    </button>
    <div id="chat-viewing-details" className="chat-viewing-details" hidden={!expanded}>
      {expanded && sections.filter(section => section.rows.length).map(({ title, rows, proposal }) =>
        <section className="chat-viewings" aria-label={title} key={title}>
          <h3>{title}{proposal && pending.length > 0 && ` · ${pending.length} chờ duyệt`}</h3>
          {rows.map(v => <article className="chat-viewing-card" key={v.id} {...(proposal ? { 'data-proposal-id': v.id } : { 'data-viewing-id': v.id })}>
            <div className="chat-viewing-heading"><strong><Icon name="calendar-days" />{proposal ? 'Đề nghị xem' : 'Lịch xem'} {roomCode}</strong><Badge status={v.status}>{proposal && proposalLabels[v.status]}</Badge></div>
            <p className="chat-viewing-time">{dateLabel(v.date)} · {v.time} (UTC+7)</p>
            {address && <p>{address}</p>}
            {v.notes && <p>{v.notes}</p>}
            {v.reason && <p>Lý do: {v.reason}</p>}
            {!proposal && v.status === 'COMPLETED' && <Badge status={v.decision} />}
            <div className="chat-viewing-actions">
              {post?.public && <Button variant="small" onClick={() => navigate('detail', post.id)}>Xem phòng</Button>}
              {proposal ? <ViewingProposalActions viewing={v} /> : <ViewingActions viewing={v} />}
            </div>
          </article>)}
        </section>)}
    </div>
  </div>;
}
function SharedPost({ id, olderPost }) {
  const { data, room, navigate } = useApp();
  const known = data.posts.find(p => p.id === id);
  const [received, setReceived] = useState(null);
  useEffect(() => {
    if (known || olderPost) return;
    const controller = new AbortController();
    request('/posts/' + id, { signal: controller.signal }).then(post => {
      if (!controller.signal.aborted) setReceived(post);
    }).catch(() => {}); // A shared post may no longer be public.
    return () => controller.abort();
  }, [id, known, olderPost]);
  const raw = olderPost ?? received;
  const p = known ?? (raw && postData(raw));
  const r = room(p?.roomId) ?? (raw?.room && roomData(raw.room));
  return p && r && p.status === 'APPROVED' ? <button type="button" className="shared-post-card" onClick={() => navigate('detail', id)}><img src={asset(p.photo)} alt="" /><span><strong>{p.title}</strong><small>{shortMoney(r.price)} / tháng · {r.area} m²</small></span></button> : <p className="muted tiny">Tin phòng không còn hiển thị.</p>;
}

export function Roommates() {
  const { data, route, me, person, saveResult, isPending, run, openRoommateChat, openDialog } = useApp();
  const [tab, setTab] = useState(route.id === 'outgoing' || route.id === 'incoming' ? route.id : 'matches');
  useEffect(() => { if (route.id === 'outgoing' || route.id === 'incoming') setTab(route.id); }, [route.id]);
  const invites = data.roommateInvites.filter(invite => [invite.senderId, invite.receiverId].includes(me));
  const incoming = invites.filter(invite => invite.receiverId === me);
  const outgoing = invites.filter(invite => invite.senderId === me);
  const visible = tab === 'incoming' ? incoming : outgoing;
  const profiles = Object.values(data.roommateProfiles).sort((a, b) => a.rank - b.rank);
  const current = data.contracts.find(contract => contract.status === 'ACTIVE' && contract.tenantId === me);
  const edit = () => openDialog('roommate-profile');

  return <>
    <RoommateSwipeGuide key={me} accountId={me} />
    <PageHeader title="Tìm bạn ở ghép">
      <Button variant="primary" icon="user-round" onClick={edit}>{data.roommateProfile ? 'Sửa hồ sơ ở ghép' : 'Tạo hồ sơ ở ghép'}</Button>
      {current && <Button onClick={() => openDialog('join', { id: current.id })}>Mời người ở ghép vào phòng</Button>}
    </PageHeader>
    <div className="roommate-filter"><Tabs label="Ở ghép" value={tab} onChange={setTab} items={[
      ['matches', 'Gợi ý'], ['liked', 'Bạn quan tâm'], ['incoming', `Lời mời đã nhận (${incoming.length})`], ['outgoing', `Lời mời đã gửi (${outgoing.length})`],
    ]} /></div>
    {tab === 'matches' ? <RoommateDeck profiles={profiles.filter(profile => !profile.liked)} edit={edit} />
      : tab === 'liked' ? <div className="roommate-grid">
        {profiles.filter(profile => profile.liked).map(profile => <article className="roommate-card" key={profile.id}><RoommateCard profile={profile} /></article>)}
        {!profiles.some(profile => profile.liked) && <Empty title="Chưa có hồ sơ bạn quan tâm">Vuốt phải hoặc chọn Gửi lời mời khi xem một gợi ý.</Empty>}
      </div> : <div className="stack">
        {visible.map(invite => {
          const peer = invite.senderId === me ? invite.receiverId : invite.senderId;
          const pending = isPending('roommateInvites:' + invite.id);
          const respond = (action, body) => run(() => saveResult('roommateInvites', () => send(`/roommate-requests/${invite.id}/${action}`, body), invite));
          return <div className="flat-surface invite-card" key={invite.id}>
            <Avatar id={peer} /><div><h3>{person(peer).name}</h3><p>{invite.note}</p><Badge status={invite.status} /></div>
            <div className="table-actions">
              {invite.status === 'PENDING' && invite.receiverId === me && <>
                <Button variant="primary small" disabled={pending} onClick={() => respond('response', { decision: 'ACCEPT' })}>Chấp nhận</Button>
                <Button variant="small" disabled={pending} onClick={() => respond('response', { decision: 'REJECT' })}>Từ chối</Button>
              </>}
              {invite.status === 'PENDING' && invite.senderId === me && <Button variant="small" disabled={pending} onClick={() => respond('cancel', {})}>Rút lời mời</Button>}
              {invite.status === 'ACCEPTED' && <>
                <Button variant="primary small" icon="message-circle" disabled={pending || isPending('roommate-chat:' + invite.id)} onClick={() => openRoommateChat(invite.id)}>Nhắn tin</Button>
                <Button variant="small" disabled={pending} onClick={() => respond('end', { reason: 'Kết thúc kết nối' })}>Kết thúc kết nối</Button>
              </>}
            </div>
          </div>;
        })}
        {!visible.length && <Empty title="Chưa có lời mời" />}
      </div>}
    <OccupantJoinRequests />
  </>;
}

export function Profile() {
  const { data, role, me, person, openDialog, execute, run, saveProfile, isPending, revokeSession, logout } = useApp();
  const [saving, setSaving] = useState(false), [error, setError] = useState('');
  const p = person(me), verification = data.verifications.find(v => v.userId === me);
  const save = async e => {
    e.preventDefault(); if (saving) return;
    const values = Object.fromEntries(new FormData(e.currentTarget)); setSaving(true); setError('');
    try { await saveProfile(values); } catch (e) { setError(e.message); } finally { setSaving(false); }
  };
  const settings = e => {
    e.preventDefault(); const values = Object.fromEntries(new FormData(e.currentTarget));
    const body = Object.fromEntries(Object.entries(values).filter(([, v]) => v !== '').map(([k, v]) => [k, v === 'true']));
    if (Object.keys(body).length) run(() => execute(() => send('/me/notification-settings', body, 'PATCH'), { key: 'notification-settings', refresh: false }));
  };
  return <><PageHeader title="Tài khoản của bạn" description="Thông tin cá nhân và phiên đăng nhập." /><div className="profile-grid"><section><div className="profile-identity"><Avatar id={me} /><div><h2>{p.name}</h2><p>{ROLES[role]} · Thành viên trọDay</p></div></div><div className="flat-surface padded"><h3 className="small-title">Thông tin cá nhân</h3><form className="form-grid" onSubmit={save}><Field label="Họ và tên"><input name="fullName" defaultValue={p.name} required maxLength={150} /></Field><Field label="Số điện thoại"><input value={p.phoneNumber || ''} readOnly /></Field><Field label="Email"><input value={p.email || ''} readOnly /></Field>
    <Field label="Giới tính">
      <select name="gender" defaultValue={p.gender || ''}>
        <option value="">Chưa cung cấp</option>
        {p.gender && !personalGenderChoices.some(([key]) => key === p.gender) && <option value={p.gender}>{p.gender}</option>}
        {personalGenderChoices.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
    </Field>
    <Field label="Địa chỉ"><input name="address" defaultValue={p.address || ''} /></Field><Field label="Nghề nghiệp"><input name="occupation" defaultValue={p.occupation || ''} /></Field><Field label="Trường học"><input name="university" defaultValue={p.university || ''} /></Field><Field label="Giới thiệu" full><textarea name="bio" defaultValue={p.bio || ''} /></Field>{error && <p className="form-error" role="alert">{error}</p>}<div className="field full"><Button type="submit" variant="primary" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu thay đổi'}</Button></div></form></div></section><aside><Section title="Xác minh tài khoản"><div className="subtle-panel"><Badge status={verification?.status || 'DRAFT'} /><Button onClick={() => openDialog('identity')}>Xem hồ sơ xác minh</Button></div></Section><Section title="Thông báo"><form className="flat-surface padded stack" onSubmit={settings}>{[['inAppEnabled', 'Trong ứng dụng'], ['emailEnabled', 'Qua email'], ['pushEnabled', 'Thông báo đẩy']].map(([key, label]) => <Field label={label} key={key}><select name={key} defaultValue=""><option value="">Không thay đổi</option><option value="true">Bật</option><option value="false">Tắt</option></select></Field>)}<Button type="submit">Lưu lựa chọn thông báo</Button></form></Section><Section title="Phiên đăng nhập"><div className="flat-surface padded">{data.sessions.filter(s => !s.revokedAt).map(s => <div className="list-row" key={s.id}><div><strong>{s.isCurrent ? 'Phiên hiện tại' : `Phiên #${s.id}`}</strong><small>Tạo ngày {dateLabel(s.createdAt)}</small><small>Hết hạn {dateLabel(s.expiresAt)}</small></div><Button variant="small" disabled={isPending('session:' + s.id)} onClick={() => revokeSession(s)}>Thu hồi</Button></div>)}</div></Section><Button className="profile-signout" onClick={logout}>Đăng xuất</Button></aside></div></>;
}
