import { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import OccupantJoinRequests from '../components/OccupantJoinRequests';
import { RoommateCard, RoommateDeck, RoommateSwipeGuide } from '../components/RoommateDeck';
import { request, send } from '../data/api';
import { chatPartner, chatTimeline, groupChatConversations } from '../../../shared/api/chat.ts';
import { ROLES } from '../data/navigation';
import { asset, dateLabel, shortMoney } from '../data/selectors';
import { Avatar, Badge, Button, Empty, Field, Icon, PageHeader, Section, Tabs } from '../components/ui';
import { ViewingActions, ViewingProposalActions } from './Rentals';

export function Chats() {
  const { data, route, role, me, person, room, navigate, execute, run, openDialog, drafts, setDrafts } = useApp();
  const logRef = useRef();
  const [query, setQuery] = useState('');
  const [sending, setSending] = useState(false), sendKeys = useRef(new Map());
  const visible = data.conversations.filter(c => c.users.includes(me));
  const contacts = groupChatConversations(visible, me);
  const group = contacts.find(contact => contact.conversations.some(c => c.id === route.id)) || contacts[0];
  const conversations = group?.conversations || [];
  const current = conversations.find(c => c.id === route.id) || conversations[0];
  const peer = current?.users.find(id => id !== me);
  const twoParty = Boolean(current && chatPartner(current, me));
  const inquiry = current?.type === 'ROOM_INQUIRY' && twoParty;
  const roomInfo = c => {
    const roomContext = c.roomId ? room(c.roomId) : null;
    const post = data.posts.find(p => p.id === c.postId && p.roomId === c.roomId);
    const title = [roomContext?.code, post?.title || roomContext?.title].filter(Boolean).join(' · ');
    return { roomContext, post, title: title || (c.roomId ? `Phòng #${c.roomId}` : 'Phòng đã trao đổi') };
  };
  const { roomContext, post, title: roomTitle } = inquiry ? roomInfo(current) : {};
  const canView = post?.public && roomContext?.status === 'AVAILABLE';
  const peerRole = c => c.type === 'ROOMMATE' ? 'Bạn ở ghép' : role === 'landlord' ? 'Người thuê' : 'Chủ trọ';
  const timeline = twoParty ? chatTimeline(conversations, c => c.messages) : [];
  const lastMessageId = timeline.at(-1)?.messages.at(-1)?.id;
  const readState = JSON.stringify(twoParty ? conversations.flatMap(c => {
    const last = c.messages.at(-1);
    return last?.id ? [[c.id, last.id]] : [];
  }) : []);
  const threadOpen = Boolean(route.id);
  useEffect(() => {
    if (document.hidden || (!threadOpen && window.matchMedia('(max-width: 650px)').matches) || !logRef.current?.getClientRects().length) return;
    for (const [conversationId, lastReadMessageId] of JSON.parse(readState)) {
      request(`/conversations/${conversationId}/read-state`, { method: 'PUT', body: { lastReadMessageId } }).catch(() => {});
    }
  }, [readState, threadOpen]);
  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight }); }, [group?.key, lastMessageId]);
  const sendMessage = async e => {
    e.preventDefault();
    const text = drafts[current?.id]?.trim();
    if (!text || !current || sending || !twoParty) return;
    setSending(true);
    let attempt = sendKeys.current.get(current.id);
    if (attempt?.text !== text) {
      attempt = { text, key: crypto.randomUUID() };
      sendKeys.current.set(current.id, attempt);
    }
    const result = await run(() => execute(() => send(`/conversations/${current.id}/messages`, { type: 'TEXT', content: text, clientMessageKey: attempt.key })), '');
    if (result) { sendKeys.current.delete(current.id); setDrafts(prev => ({ ...prev, [current.id]: '' })); }
    setSending(false);
  };
  return <>
    <PageHeader title="Tin nhắn" description="Trao đổi với chủ trọ và những người đã kết nối." />
    <div className={`chat-shell ${route.id ? 'thread-open' : ''}`}>
      <aside className="chat-contacts">
        <div className="chat-contact-head">
          <strong>Hội thoại</strong>
          <label className="chat-search"><Icon name="search" /><input type="search" aria-label="Tìm người đang chat" placeholder="Tìm người đang chat" value={query} onChange={e => setQuery(e.target.value)} /></label>
        </div>
        <div className="contact-list">
          {contacts.map(contact => {
            const c = contact.conversations[0];
            const other = c.users.find(id => id !== me), recent = c.messages.at(-1);
            const name = person(other).name;
            if (!name.toLocaleLowerCase('vi').includes(query.trim().toLocaleLowerCase('vi'))) return null;
            const listing = data.posts.find(p => p.id === c.postId);
            return <button type="button" key={contact.key} className={`contact ${group?.key === contact.key ? 'active' : ''}`} onClick={() => navigate('chats', group?.key === contact.key ? current.id : c.id)}>
              <Avatar id={other} /><span className="contact-copy"><strong className="contact-name">{name}</strong>
                <small>{peerRole(c)}</small>
                <span className="contact-preview">{recent?.sharedPostId ? 'Đã chia sẻ tin phòng' : recent?.text || listing?.title || 'Bắt đầu cuộc trò chuyện'}</span>
              </span><small className="contact-time">{recent?.time}</small>
            </button>;
          })}
          {!contacts.length && <Empty title="Chưa có cuộc trò chuyện">Mở tin phòng và nhắn tin với chủ trọ.</Empty>}
        </div>
      </aside>
      {current ? <section className="chat-pane" aria-label={`Hội thoại với ${person(peer).name}`}>
        <div className="chat-pane-head">
          <Button className="mobile-back" icon="arrow-left" aria-label="Danh sách tin nhắn" onClick={() => navigate('chats')} />
          <Avatar id={peer} />
          <div className="chat-person-name"><strong>{person(peer).name}</strong><small>{peerRole(current)}{roomContext?.code ? ` · ${roomContext.code}` : ''}</small></div>
          <Button variant="small" aria-label="Cài đặt thông báo hội thoại" icon="bell" onClick={() => openDialog('chat-settings', { id: current.id })} />
          {canView && <Button variant="small" icon="calendar-plus" onClick={() => openDialog('viewing', { conversationId: current.id })}>{role === 'landlord' ? 'Hẹn xem' : 'Đề nghị lịch xem'}</Button>}
        </div>
        <div className="chat-pane-body" ref={logRef} role="log" aria-label="Nội dung tin nhắn" aria-live="polite">
          {twoParty ? <>
            {timeline.map(({ conversation, messages }) => {
              const info = roomInfo(conversation);
              const detail = info.post ? ['detail', info.post.id] : info.roomContext ? ['room-detail', info.roomContext.id] : null;
              const photo = info.post?.photo || info.roomContext?.photo;
              const price = info.post?.price || info.roomContext?.price;
              return <div key={`${conversation.id}:${messages[0]?.id ?? 'empty'}`}>
                {conversation.type === 'ROOM_INQUIRY' ? <button type="button" className="shared-post-card chat-room-event" disabled={!detail} onClick={() => { if (detail) navigate(...detail); }}>
                  {photo ? <img src={asset(photo)} alt="" /> : <Icon name="building-2" />}<span><strong>{info.title}</strong>{price > 0 && <small>{shortMoney(price)} / tháng</small>}</span>
                </button> : <p className="chat-connection-note">Trao đổi ở ghép</p>}
                {messages.map((m, index) => <div key={m.id}>
                  {m.sentAt && m.sentAt.slice(0, 10) !== messages[index - 1]?.sentAt?.slice(0, 10) && <div className="chat-day-divider">{dateLabel(m.sentAt)}</div>}
                  <div className={`message-row ${m.senderId === me ? 'mine' : ''}`}>
                    {m.senderId !== me && <Avatar id={m.senderId} />}
                    <div className="message-bubble">
                      {m.sharedPostId && <SharedPost id={m.sharedPostId} />}
                      {m.text && <div className="message-text">{m.text}</div>}
                      <small className="message-meta">{m.time}</small>
                    </div>
                  </div>
                </div>)}
                {!messages.length && <p className="muted tiny">Gửi lời chào để bắt đầu cuộc trò chuyện.</p>}
              </div>;
            })}
            {inquiry && <ChatViewings conversation={current} post={post} />}
          </> : <Empty title="Hội thoại cần kiểm tra quyền truy cập">Chưa thể hiển thị nội dung của cuộc trò chuyện này.</Empty>}
        </div>
        <form className="chat-composer" aria-label="Soạn tin nhắn" onSubmit={sendMessage}>
          {conversations.length > 1 ? <div className="chat-room-picker">
            <label htmlFor="chat-room-context">Trao đổi về</label>
            <select id="chat-room-context" value={current.id} disabled={sending} onChange={e => navigate('chats', e.target.value)}>
              {conversations.map(c => <option key={c.id} value={c.id}>{c.type === 'ROOMMATE' ? 'Ở ghép' : roomInfo(c).title}</option>)}
            </select>
          </div> : inquiry && <div className="chat-room-picker"><Icon name="building-2" /><span>Trao đổi về</span><strong>{roomTitle}</strong></div>}
          <div className="chat-compose-row">
            <textarea name="message" aria-label="Nhập tin nhắn" placeholder="Nhập tin nhắn..." rows={1} maxLength={2000}
              value={drafts[current.id] || ''} onChange={e => setDrafts(prev => ({ ...prev, [current.id]: e.target.value }))}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); sendMessage(e); } }} />
            <Button type="submit" variant="primary" icon="send" aria-label="Gửi tin nhắn" disabled={sending || !twoParty || !drafts[current.id]?.trim()} />
          </div>
          <small className="composer-help">Enter để gửi · Shift + Enter để xuống dòng</small>
        </form>
      </section> : <Empty title="Chọn một cuộc trò chuyện" />}
      {twoParty && <aside className="chat-context">
        {conversations.some(c => c.type === 'ROOM_INQUIRY') ? <Section title="Phòng đã trao đổi">
          <div className="chat-context-list">{conversations.filter(c => c.type === 'ROOM_INQUIRY').map(c => {
            const info = roomInfo(c);
            const photo = info.post?.photo || info.roomContext?.photo;
            return <button type="button" key={c.id} className={`context-choice ${c.id === current.id ? 'active' : ''}`} aria-pressed={c.id === current.id} disabled={sending} onClick={() => navigate('chats', c.id)}>
              {photo && <img src={asset(photo)} alt="" />}<span><strong>{info.title}</strong></span>
            </button>;
          })}</div>
        </Section> : <Section title="Người đã kết nối"><div className="chat-peer-context"><Avatar id={peer} /><strong>{person(peer).name}</strong></div></Section>}
      </aside>}
    </div>
  </>;
}

function ChatViewings({ conversation, post }) {
  const { data, room, house, navigate } = useApp();
  const belongs = item => item.conversationId === conversation.id && item.roomId === conversation.roomId;
  const sections = [
    { title: 'Đề nghị lịch xem', rows: data.viewingProposals.filter(belongs), proposal: true },
    { title: 'Lịch xem phòng', rows: data.viewings.filter(belongs), proposal: false },
  ];
  return sections.filter(section => section.rows.length).map(({ title, rows, proposal }) => <section className="chat-viewings" aria-label={title} key={title}>
    <h3>{title}{proposal && ` · ${rows.filter(v => v.status === 'PENDING').length} chờ duyệt`}</h3>
    {rows.map(v => {
      const r = room(v.roomId), address = house(r?.houseId)?.address;
      return <article className="chat-viewing-card" key={v.id} {...(proposal ? { 'data-proposal-id': v.id } : { 'data-viewing-id': v.id })}>
        <div className="chat-viewing-heading"><strong><Icon name="calendar-days" />{proposal ? 'Đề nghị xem' : 'Lịch xem'} {r?.code || v.roomId}</strong><Badge status={v.status}>{proposal && ({ ACCEPTED: 'Đã chấp nhận', EXPIRED: 'Đã hết hạn' })[v.status]}</Badge></div>
        <p className="chat-viewing-time">{dateLabel(v.date)} · {v.time} (UTC+7)</p>
        {address && <p>{address}</p>}
        {v.notes && <p>{v.notes}</p>}
        {v.reason && <p>Lý do: {v.reason}</p>}
        {!proposal && v.status === 'COMPLETED' && <Badge status={v.decision} />}
        <div className="chat-viewing-actions">
          {post?.public && <Button variant="small" onClick={() => navigate('detail', post.id)}>Xem phòng</Button>}
          {proposal ? <ViewingProposalActions viewing={v} /> : <ViewingActions viewing={v} />}
        </div>
      </article>;
    })}
  </section>);
}
function SharedPost({ id }) { const { data, room, navigate } = useApp(); const p = data.posts.find(p => p.id === id), r = room(p?.roomId); return p && r && p.status === 'APPROVED' ? <button type="button" className="shared-post-card" onClick={() => navigate('detail', id)}><img src={asset(p.photo)} alt="" /><span><strong>{p.title}</strong><small>{shortMoney(r.price)} / tháng · {r.area} m²</small></span></button> : <p className="muted tiny">Tin phòng không còn hiển thị.</p>; }

export function Roommates() {
  const { data, route, me, person, execute, run, openRoommateChat, openDialog } = useApp();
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
    <div className="filter-bar"><Tabs value={tab} onChange={setTab} items={[
      ['matches', 'Gợi ý'], ['liked', 'Bạn quan tâm'], ['incoming', `Lời mời đã nhận (${incoming.length})`], ['outgoing', `Lời mời đã gửi (${outgoing.length})`],
    ]} /></div>
    {tab === 'matches' ? <RoommateDeck profiles={profiles.filter(profile => !profile.liked)} edit={edit} />
      : tab === 'liked' ? <div className="roommate-grid">
        {profiles.filter(profile => profile.liked).map(profile => <article className="roommate-card" key={profile.id}><RoommateCard profile={profile} /></article>)}
        {!profiles.some(profile => profile.liked) && <Empty title="Chưa có hồ sơ bạn quan tâm">Vuốt phải hoặc chọn Gửi lời mời khi xem một gợi ý.</Empty>}
      </div> : <div className="stack">
        {visible.map(invite => {
          const peer = invite.senderId === me ? invite.receiverId : invite.senderId;
          const decision = value => run(() => execute(() => send(`/roommate-requests/${invite.id}/response`, { decision: value })));
          return <div className="flat-surface invite-card" key={invite.id}>
            <Avatar id={peer} /><div><h3>{person(peer).name}</h3><p>{invite.note}</p><Badge status={invite.status} /></div>
            <div className="table-actions">
              {invite.status === 'PENDING' && invite.receiverId === me && <>
                <Button variant="primary small" onClick={() => decision('ACCEPT')}>Chấp nhận</Button>
                <Button variant="small" onClick={() => decision('REJECT')}>Từ chối</Button>
              </>}
              {invite.status === 'PENDING' && invite.senderId === me && <Button variant="small" onClick={() => run(() => execute(() => send(`/roommate-requests/${invite.id}/cancel`, {})))}>Rút lời mời</Button>}
              {invite.status === 'ACCEPTED' && <>
                <Button variant="primary small" icon="message-circle" onClick={() => openRoommateChat(invite.id)}>Nhắn tin</Button>
                <Button variant="small" onClick={() => run(() => execute(() => send(`/roommate-requests/${invite.id}/end`, { reason: 'Kết thúc kết nối' })))}>Kết thúc kết nối</Button>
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
  const { data, role, me, person, openDialog, execute, run, saveProfile, revokeSession, logout } = useApp();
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
    if (Object.keys(body).length) run(() => execute(() => send('/me/notification-settings', body, 'PATCH')));
  };
  return <><PageHeader title="Tài khoản của bạn" description="Thông tin cá nhân và phiên đăng nhập." /><div className="profile-grid"><section><div className="profile-identity"><Avatar id={me} /><div><h2>{p.name}</h2><p>{ROLES[role]} · Thành viên Trọday</p></div></div><div className="flat-surface padded"><h3 className="small-title">Thông tin cá nhân</h3><form className="form-grid" onSubmit={save}><Field label="Họ và tên"><input name="fullName" defaultValue={p.name} required maxLength={150} /></Field><Field label="Số điện thoại"><input value={p.phoneNumber || ''} readOnly /></Field><Field label="Email"><input value={p.email || ''} readOnly /></Field><Field label="Địa chỉ"><input name="address" defaultValue={p.address || ''} /></Field><Field label="Nghề nghiệp"><input name="occupation" defaultValue={p.occupation || ''} /></Field><Field label="Trường học"><input name="university" defaultValue={p.university || ''} /></Field><Field label="Giới thiệu" full><textarea name="bio" defaultValue={p.bio || ''} /></Field>{error && <p className="form-error" role="alert">{error}</p>}<div className="field full"><Button type="submit" variant="primary" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu thay đổi'}</Button></div></form></div></section><aside><Section title="Xác minh tài khoản"><div className="subtle-panel"><Badge status={verification?.status || 'DRAFT'} /><Button onClick={() => openDialog('identity')}>Xem hồ sơ xác minh</Button></div></Section><Section title="Thông báo"><form className="flat-surface padded stack" onSubmit={settings}>{[['inAppEnabled', 'Trong ứng dụng'], ['emailEnabled', 'Qua email'], ['pushEnabled', 'Thông báo đẩy']].map(([key, label]) => <Field label={label} key={key}><select name={key} defaultValue=""><option value="">Không thay đổi</option><option value="true">Bật</option><option value="false">Tắt</option></select></Field>)}<Button type="submit">Lưu lựa chọn thông báo</Button></form></Section><Section title="Phiên đăng nhập"><div className="flat-surface padded">{data.sessions.filter(s => !s.revokedAt).map(s => <div className="list-row" key={s.id}><div><strong>{s.isCurrent ? 'Phiên hiện tại' : `Phiên #${s.id}`}</strong><small>Tạo ngày {dateLabel(s.createdAt)}</small><small>Hết hạn {dateLabel(s.expiresAt)}</small></div><Button variant="small" onClick={() => revokeSession(s)}>Thu hồi</Button></div>)}</div></Section><Button className="profile-signout" onClick={logout}>Đăng xuất</Button></aside></div></>;
}
