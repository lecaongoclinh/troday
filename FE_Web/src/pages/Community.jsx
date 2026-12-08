import { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import OccupantJoinRequests from '../components/OccupantJoinRequests';
import GroupChats from '../components/GroupChats';
import { RoommateCard, RoommateDeck, RoommateSwipeGuide } from '../components/RoommateDeck';
import { request, send, isOnListPage } from '../data/api';
import { ROLES } from '../data/navigation';
import { asset, dateLabel, shortMoney } from '../data/selectors';
import { Avatar, Badge, Button, Empty, Field, Icon, PageHeader, Section, Tabs } from '../components/ui';
import { ViewingActions, ViewingProposalActions } from './Rentals';

export function Chats() {
  const { data, route, role, me, person, room, navigate, execute, run, openDialog, drafts, setDrafts, markConversationRead, setListQuery, loading } = useApp();
  const logRef = useRef();
  const [query, setQuery] = useState('');
  const [groupMode, setGroupMode] = useState(false), [groupSource, setGroupSource] = useState(null);
  const [sending, setSending] = useState(false), sendKey = useRef(null);
  const visible = data.conversations.filter(c => c.users.includes(me));
  const conversations = visible.filter(c => isOnListPage(data, c.id));
  const current = visible.find(c => c.id === route.id) || conversations[0];
  const peer = current?.users.find(id => id !== me), messages = current?.messages || [];
  const last = messages.at(-1);
  const twoParty = current?.users.length === 2;
  const inquiry = current?.type === 'ROOM_INQUIRY' && twoParty;
  const roomContext = inquiry ? room(current.roomId) : null;
  const post = inquiry ? data.posts.find(p => p.id === current.postId && p.roomId === current.roomId) : null;
  const canView = post?.public && roomContext?.status === 'AVAILABLE';
  const peerRole = c => c.type === 'ROOMMATE' ? 'Bạn ở ghép' : role === 'landlord' ? 'Người thuê' : 'Chủ trọ';
  const roomTitle = roomContext ? [roomContext.code, post?.title || roomContext.title].filter(Boolean).join(' · ') : '';
  useEffect(() => { if (!current?.id || !last?.id || document.hidden || (!route.id && window.matchMedia('(max-width: 650px)').matches) || !logRef.current?.getClientRects().length) return; request(`/conversations/${current.id}/read-state`, { method: 'PUT', body: { lastReadMessageId: last.id } }).then(() => markConversationRead()).catch(() => {}); }, [current?.id, last?.id, route.id, markConversationRead]);
  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight }); }, [current?.id, last?.id]);
  const sendMessage = async e => {
    e.preventDefault();
    const text = drafts[current?.id]?.trim();
    if (!text || !current || sending || !twoParty) return;
    setSending(true);
    if (sendKey.current?.conversationId !== current.id || sendKey.current?.text !== text) sendKey.current = { conversationId: current.id, text, key: crypto.randomUUID() };
    const result = await run(() => execute(() => send(`/conversations/${current.id}/messages`, { type: 'TEXT', content: text, clientMessageKey: sendKey.current.key })), '');
    if (result) { sendKey.current = null; setDrafts(prev => ({ ...prev, [current.id]: '' })); }
    setSending(false);
  };
  if (groupMode) return <GroupChats source={groupSource} onBack={()=>{setGroupMode(false);setGroupSource(null);}} />;
  return <>
    <PageHeader title="Tin nhắn" description="Trao đổi với chủ trọ và những người đã kết nối."><Button onClick={()=>{setGroupSource(null);setGroupMode(true);}}>Nhóm & lời mời</Button></PageHeader>
    <div className={`chat-shell ${route.id ? 'thread-open' : ''}`}>
      <aside className="chat-contacts">
        <div className="chat-contact-head">
          <strong>Hội thoại</strong>
          <label className="chat-search"><Icon name="search" /><input type="search" aria-label="Tìm người đang chat" placeholder="Tìm người đang chat" value={query} onChange={e => setQuery(e.target.value)} /></label>
        </div>
        <div className="contact-list">
          {conversations.filter(c => person(c.users.find(id => id !== me)).name.toLocaleLowerCase('vi').includes(query.trim().toLocaleLowerCase('vi'))).map(c => {
            const other = c.users.find(id => id !== me), recent = c.messages.at(-1);
            const listing = data.posts.find(p => p.id === c.postId);
            const preview = recent?.sharedPostId || c.lastMessageType === 'POST_SHARE' ? 'Đã chia sẻ tin phòng' : recent?.text || c.lastMessageText || listing?.title || 'Bắt đầu cuộc trò chuyện';
            const sentByMe = (recent?.senderId || c.lastMessageSenderId) === me;
            return <button type="button" key={c.id} className={`contact ${current?.id === c.id ? 'active' : ''} ${c.unreadCount ? 'unread' : ''}`} onClick={() => navigate('chats', c.id)}>
              <Avatar id={other} /><span className="contact-copy"><strong className="contact-name">{person(other).name}</strong>
                <small>{peerRole(c)}{c.roomId && room(c.roomId)?.code ? ` · ${room(c.roomId).code}` : ''}</small>
                <span className={`contact-preview ${sentByMe ? 'outgoing' : ''}`}>{preview}</span>
              </span><small className="contact-time">{recent?.time}</small>{c.unreadCount > 0 && <span className="contact-unread-count">{c.unreadCount > 99 ? '99+' : c.unreadCount}</span>}
            </button>;
          })}
          {!conversations.length && <Empty title="Chưa có cuộc trò chuyện">Mở tin phòng và nhắn tin với chủ trọ.</Empty>}
        </div>
        {data.pagination?.totalPages > 1 && <div className="chat-paging">
          <Button variant="small" disabled={loading || data.pagination.page <= 1} onClick={() => setListQuery({ page: data.pagination.page - 1 })}>Trước</Button>
          <small>{data.pagination.page}/{data.pagination.totalPages}</small>
          <Button variant="small" disabled={loading || data.pagination.page >= data.pagination.totalPages} onClick={() => setListQuery({ page: data.pagination.page + 1 })}>Sau</Button>
        </div>}
      </aside>
      {current ? <section className="chat-pane" aria-label={`Hội thoại với ${person(peer).name}`}>
        <div className="chat-pane-head">
          <Button className="mobile-back" icon="arrow-left" aria-label="Danh sách tin nhắn" onClick={() => navigate('chats')} />
          <Avatar id={peer} />
          <div className="chat-person-name"><strong>{person(peer).name}</strong><small>{peerRole(current)}{roomContext?.code ? ` · ${roomContext.code}` : ''}</small></div>
          <Button variant="small" aria-label="Cài đặt thông báo hội thoại" icon="bell" onClick={() => openDialog('chat-settings', { id: current.id })} />
          {inquiry && role==='tenant' && <Button variant="small" onClick={()=>{setGroupSource(current);setGroupMode(true);}}>Tạo nhóm trao đổi phòng</Button>}
          {canView && <Button variant="small" icon="calendar-plus" onClick={() => openDialog('viewing', { conversationId: current.id })}>{role === 'landlord' ? 'Hẹn xem' : 'Đề nghị lịch xem'}</Button>}
        </div>
        <div className="chat-pane-body" ref={logRef} role="log" aria-label="Nội dung tin nhắn" aria-live="polite">
          {twoParty ? <>
            {roomContext && <button type="button" className="shared-post-card chat-room-event" onClick={() => navigate(post ? 'detail' : 'room-detail', post?.id || roomContext.id)}><img src={asset(post?.photo || roomContext.photo)} alt="" /><span><strong>{roomTitle}</strong><small>{shortMoney(roomContext.price)} / tháng</small></span></button>}
            {current.type === 'ROOMMATE' && <p className="chat-connection-note">Hai bạn đã kết nối để trao đổi về việc ở ghép.</p>}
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
            {inquiry && <ChatViewings conversation={current} post={post} />}
          </> : <Empty title="Hội thoại cần kiểm tra quyền truy cập">Chưa thể hiển thị nội dung của cuộc trò chuyện này.</Empty>}
        </div>
        <form className="chat-composer" aria-label="Soạn tin nhắn" onSubmit={sendMessage}>
          {roomContext && <div className="chat-room-picker"><Icon name="building-2" /><span>Trao đổi về</span><strong>{roomTitle}</strong></div>}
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
        {inquiry ? <Section title="Phòng đã trao đổi">
          {roomContext && <button type="button" className="chat-context-card" onClick={() => navigate(post ? 'detail' : 'room-detail', post?.id || roomContext.id)}>
            <img src={asset(post?.photo || roomContext.photo)} alt="" /><strong>{roomTitle}</strong><small>{shortMoney(roomContext.price)} / tháng</small>
          </button>}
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
  const { data, route, me, person, execute, run, openRoommateChat, openDialog, navigate } = useApp();
  const [tab, setTab] = useState(['incoming', 'outgoing'].includes(route.id) ? route.id : 'matches'), [location, setLocation] = useState('all');
  const invites = data.roommateInvites.filter(i => [i.senderId, i.receiverId].includes(me));
  const profiles = Object.entries(data.roommateProfiles)
    .filter(([, p]) => p.tenantId !== me && (location === 'all' || p.location === location))
    .sort(([, a], [, b]) => a.rank - b.rank);
  const chat = invite => openRoommateChat(invite.id);
  const current = data.contracts.find(c => c.status === 'ACTIVE' && c.tenantId === me);
  return <><PageHeader title="Ở hợp gu, sống hợp ý" description="Tìm một người bạn cùng chia sẻ không gian sống."><Button variant="primary" icon="user-round" onClick={() => openDialog('roommate-profile')}>{data.roommateProfile ? 'Sửa hồ sơ của bạn' : 'Tạo hồ sơ ở ghép'}</Button>{current && <Button onClick={() => openDialog('join', { id: current.id })}>Mời người ở ghép vào phòng</Button>}</PageHeader><div className="roommate-intro"><span>✳</span><div><h2>Cùng nhà, cùng gu.</h2><p>Một vài điểm chung, nhiều câu chuyện mới. Bắt đầu bằng việc hiểu nhau.</p></div><div className="roommate-avatars">{profiles.slice(0, 3).map(([id, p]) => <Avatar key={id} id={p.tenantId} />)}</div></div><div className="filter-bar"><Tabs value={tab} onChange={setTab} items={ [['matches', 'Người phù hợp'], ['incoming', `Lời mời dành cho bạn (${invites.filter(i => i.receiverId === me).length})`], ['outgoing', `Đã mời (${invites.filter(i => i.senderId === me).length})`]] } />{tab === 'matches' && <select className="search-input" aria-label="Khu vực ở ghép" value={location} onChange={e => setLocation(e.target.value)}><option value="all">Tất cả khu vực</option><option>Cầu Giấy</option><option>Thanh Xuân</option></select>}</div>{tab === 'matches' ? <div className="roommate-grid">{profiles.map(([id, p], index) => <article className={`roommate-card tone-${index}`} key={id}><div className="roommate-card-top"><Avatar id={id} /><Badge tone="green">{p.housingStatus === 'NO_ACCOMMODATION' ? 'Cùng tìm phòng' : 'Đang có phòng'}</Badge></div><h2>{p.name}</h2><p><Icon name="map-pin" />{p.location}, Hà Nội</p><div className="roommate-budget"><small>NGÂN SÁCH MỖI THÁNG</small><strong>{shortMoney(p.budgetMin)} — {shortMoney(p.budgetMax)}</strong></div><div className="roommate-tags">{p.habits.split(' · ').map(tag => <span key={tag}>{tag}</span>)}</div><p className="muted tiny">Sẵn sàng từ {dateLabel(p.available)}</p><Button variant="primary" onClick={() => openDialog('roommate-person', { id })}>Tìm hiểu thêm <Icon name="arrow-right" /></Button></article>)}</div> : <div className="stack">{invites.filter(i => tab === 'incoming' ? i.receiverId === me : i.senderId === me).map(i => { const peer = i.senderId === me ? i.receiverId : i.senderId; return <div className="flat-surface invite-card" key={i.id}><Avatar id={peer} /><div><h3>{person(peer).name}</h3><p>{i.note}</p><Badge status={i.status} /></div><div className="table-actions">{i.status === 'PENDING' && i.receiverId === me && <><Button variant="primary small" onClick={() => run(() => execute(() => send(`/roommate-requests/${i.id}/response`, { decision: 'ACCEPT' })))}>Chấp nhận</Button><Button variant="small" onClick={() => run(() => execute(() => send(`/roommate-requests/${i.id}/response`, { decision: 'REJECT' })))}>Từ chối</Button></>}{i.status === 'PENDING' && i.senderId === me && <Button variant="small" onClick={() => run(() => execute(() => send(`/roommate-requests/${i.id}/cancel`, {})))}>Rút lời mời</Button>}{i.status === 'ACCEPTED' && <><Button variant="primary small" icon="message-circle" onClick={() => chat(i)}>Nhắn tin</Button><Button variant="small" onClick={() => run(() => execute(() => send(`/roommate-requests/${i.id}/end`, { reason: 'Kết thúc kết nối' })))}>Kết thúc kết nối</Button></>}</div></div>; })}{!invites.some(i => tab === 'incoming' ? i.receiverId === me : i.senderId === me) && <Empty title={'Chưa có lời mời'}>Tìm một người bạn hợp gu và gửi lời chào.</Empty>}</div>}<OccupantJoinRequests /></>;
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
