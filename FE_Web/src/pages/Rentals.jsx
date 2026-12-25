import { useRef, useState } from 'react';
import { attendanceWarning } from '../../../shared/api/viewing.ts';
import { useApp } from '../context/AppContext';
import PostGallery from '../components/PostGallery';
import { PostContent } from '../components/PostContent';
import { SearchChoice } from '../components/SearchChoice';
import { ListSearch, TablePagination } from '../components/ListControls';
import { isOnListPage } from '../data/api';
import { asset, dateLabel, houseVerified, money, ownHouses, ownRooms, shortMoney } from '../data/selectors';
import { Avatar, Badge, Button, Empty, Field, Icon, PageHeader, Section, Table, Tabs } from '../components/ui';

export function RoomDetail() {
  const { data, route, role, me, room, house, person, navigate, toggleFavorite, isPending, startChat, openDialog, notify } = useApp();
  const [tab, setTab] = useState('overview');
  const p = route.view === 'detail' ? data.posts.find(p => p.id === route.id) : null;
  const r = room(p?.roomId || route.id), h = house(r?.houseId);
  if (!r || !h || (role === 'landlord' && h.ownerId !== me) || (role === 'tenant' && (p?.status !== 'APPROVED' && !data.posts.some(p => p.roomId === r.id && p.status === 'APPROVED')))) return <Empty title="Không tìm thấy phòng" action={<Button onClick={() => navigate(role === 'tenant' ? 'discover' : route.view === 'detail' ? 'listings' : 'properties')}>Quay lại danh sách</Button>}>Phòng hoặc tin đăng này hiện không khả dụng.</Empty>;
  const saved = p && data.favorites.includes(p.id);
  const stay = data.contracts.filter(c => c.roomId === r.id).flatMap(c => c.members.map(m => ({ ...m, contractId: c.id }))).find(m => m.tenantId === me && ['ACTIVE', 'LEFT'].includes(m.status));
  const services = role !== 'landlord' ? data.publicServices.map(s => ({ ...s, price: s.effectiveUnitPrice ?? s.unitPrice })) : data.roomServices.filter(s => s.roomId === r.id && s.active).map(s => ({ ...data.services.find(x => x.id === s.serviceId), override: s.override })).filter(s => s.active);
  const chatPostId = p?.id || data.posts.find(p => p.roomId === r.id)?.id;
  return <><PageHeader title={p?.title || r.title} description={`${r.code} · ${h.address}`}><Button icon="arrow-left" onClick={() => navigate(role === 'tenant' ? 'discover' : route.view === 'detail' ? 'listings' : 'properties')}>Danh sách</Button>{role === 'landlord' && <Button icon="pencil" onClick={() => openDialog('room', { id: r.id })}>Sửa phòng</Button>}{role === 'tenant' && p && <Button icon="heart" aria-pressed={saved} disabled={isPending('favorite:' + p.id)} onClick={() => toggleFavorite(p.id)}>{saved ? 'Đã lưu' : 'Lưu tin'}</Button>}</PageHeader>
    <div className="detail-layout"><div>
      {p && <PostGallery key={p.id} post={p} />}
      <div className="detail-info"><div><span className="muted tiny">Diện tích</span><strong>{r.area} m²</strong></div><div><span className="muted tiny">Sức chứa</span><strong>{r.capacity} người</strong></div><div><span className="muted tiny">Khoảng cách</span><strong>{r.distance == null ? 'Chưa có' : `${r.distance} km`}</strong></div></div>{route.view === 'room-detail' && <div className="section-bar"><Tabs value={tab} onChange={setTab} items={role === 'landlord' ? [['overview', 'Tổng quan'], ['posts', 'Tin đăng'], ['residents', 'Người ở'], ['services', 'Dịch vụ']] : [['overview', 'Tổng quan'], ['posts', 'Tin đăng'], ['services', 'Dịch vụ']]} /></div>}{tab === 'overview' && <>{p ? (p.description && <Section title="Mô tả thêm"><PostContent content={p.description} /></Section>) : <Section title="Về căn phòng này"><PostContent content={r.description} /><p className="muted tiny">{h.name} · {h.address}</p></Section>}<Section title="Những tiện ích dành cho bạn"><div className="amenity-list">{(p?.amenities || r.amenities).map(a => <span key={a}>{a}</span>)}</div></Section></>}{(tab === 'overview' || tab === 'services') && <Section title="Dịch vụ áp dụng"><div className="flat-surface padded">{services.length ? services.map(s => <div className="list-row" key={s.id}><strong>{s.name}</strong><span>{money(s.override ?? s.price)} / {s.unit}</span></div>) : <Empty title="Chưa có dịch vụ" />}</div></Section>}{tab === 'overview' && <Section title="Đánh giá phòng" action={stay && <Button onClick={() => openDialog('review', { roomId: r.id, contractId: stay.contractId, memberId: stay.id })}>Viết đánh giá</Button>}><div className="flat-surface padded">{data.reviews.map(v => <div className="list-row" key={v.id}><div><strong>{v.reviewerDisplayName} · {v.rating}/5</strong><p>{v.content}</p></div>{role === 'admin' && <Button onClick={() => openDialog('moderate-review', { id: v.id })}>Ẩn đánh giá</Button>}</div>)}{!data.reviews.length && <Empty title="Chưa có đánh giá" />}</div></Section>}{tab === 'posts' && <Section title="Tin đăng của phòng" action={role === 'landlord' && <Button variant="primary" icon="plus" onClick={() => openDialog('listing', { roomId: r.id })}>Tạo tin</Button>}><Table rows={data.posts.filter(post => post.roomId === r.id && (role !== 'tenant' || post.status === 'APPROVED'))} columns={[{ label: 'Tiêu đề', key: 'title' }, { label: 'Trạng thái', render: p => <Badge status={p.status} /> }, { actions: true, render: p => <Button variant="small" onClick={() => navigate('detail', p.id)}>Xem tin</Button> }]} /></Section>}{tab === 'residents' && <Section title="Người đang ở"><div className="flat-surface padded">{data.contracts.filter(c => c.roomId === r.id).flatMap(c => c.members.filter(m => m.status === 'ACTIVE')).map(m => <div className="list-row" key={m.id}><div><strong>{m.name}</strong><small>Vào ở {dateLabel(m.moveIn)}</small></div><Badge status="ACTIVE" /></div>)}</div></Section>}</div><aside className="detail-sidebar"><div className="eyebrow">Không gian của bạn</div><div className="price">{shortMoney(r.price)}<small> / tháng</small></div><p className="muted tiny">Tiền cọc {money(r.deposit)}</p><Badge status={r.status} /><div className="list-row"><Avatar id={h.ownerId} /><div className="owner-copy"><strong>{person(h.ownerId).name}</strong><small>Chủ trọ · {h.name}</small></div></div>{role === 'tenant' && <div className="stack"><Button variant="primary" icon="message-circle" disabled={isPending('chat:' + chatPostId)} onClick={() => startChat(chatPostId)}>Nhắn tin với chủ trọ</Button><Button icon="calendar-plus" disabled={r.status !== 'AVAILABLE'} onClick={() => openDialog('viewing', { roomId: r.id, postId: p?.id })}>Đề nghị lịch xem</Button><Button icon="share-2" onClick={() => openDialog('share-post', { postId: p?.id || data.posts.find(p => p.roomId === r.id)?.id })}>Chia sẻ cho bạn ghép</Button><Button variant="text-button" icon="flag" onClick={() => openDialog('report', { postId: p?.id, roomId: r.id })}>Báo cáo tin đăng</Button></div>}</aside></div></>;
}

export function Properties() {
  const { data, me, navigate, openDialog } = useApp();
  const houses = ownHouses(data, me);
  const [selected, setSelected] = useState(houses[0]?.id);
  const [filter, setFilter] = useState('all');
  const house = houses.find(h => h.id === selected) ?? houses[0];
  const choices = houses.map(h => ({ id: h.id, label: h.name, detail: h.address }));
  const verified = house && houseVerified(data, house.id);
  const rooms = data.rooms.filter(r => r.houseId === house?.id && (filter === 'all' || r.status === filter));

  function selectHouse(id) {
    if (id === house.id) return;
    setSelected(id);
    setFilter('all');
  }

  return <>
    <PageHeader title="Nhà & phòng" description="Chăm chút từng không gian, quản lý từng căn phòng.">
      <Button icon="plus" onClick={() => openDialog('house')}>Thêm nhà trọ</Button>
      <Button variant="primary" icon="plus" disabled={!house} onClick={() => openDialog('room', { houseId: house.id })}>Thêm phòng</Button>
    </PageHeader>
    {house ? <div className="house-rooms">
      <div className="house-selector">
        <Icon name="search" width={18} height={18} />
        <SearchChoice searchOnly label="Nhà trọ" placeholder="Tìm nhà trọ theo tên hoặc địa chỉ"
          choices={choices} selected={house} onSelect={selectHouse} />
      </div>
      <div className="house-toolbar">
        <div aria-live="polite">
          <div className="house-title">
            <h2>{house.name}</h2>
            <Badge tone={verified ? 'green' : 'yellow'}>{verified ? 'Đã xác minh' : 'Chưa xác minh'}</Badge>
          </div>
          <p>{house.address}</p>
        </div>
        <div className="heading-actions">
          <Button variant="small" icon="pencil" onClick={() => openDialog('house', { id: house.id })}>Sửa nhà</Button>
          <Button variant="small" icon="badge-check" onClick={() => openDialog('house-proof', { houseId: house.id })}>Quyền cho thuê</Button>
          <Button variant="small" onClick={() => navigate('services', house.id)}>Dịch vụ</Button>
        </div>
      </div>
      <div className="filter-bar room-status">
        <Tabs value={filter} onChange={setFilter} items={[
          ['all', 'Tất cả'], ['AVAILABLE', 'Còn phòng'], ['OCCUPIED', 'Đang cho thuê'],
          ['RESERVED', 'Đã giữ chỗ'], ['MAINTENANCE', 'Bảo trì']
        ]} />
      </div>
      <Table rows={rooms} columns={[
        { label: 'Phòng', render: r => <div><strong>{r.code}</strong>{r.title !== r.code && <span className="cell-sub">{r.title}</span>}</div> },
        { label: 'Diện tích', render: r => `${r.area} m² · ${r.capacity} người` },
        { label: 'Giá thuê', render: r => money(r.price) },
        { label: 'Trạng thái', render: r => <Badge status={r.status} /> },
        { actions: true, render: r => <div className="table-actions">
          <Button variant="small" onClick={() => navigate('room-detail', r.id)}>Chi tiết</Button>
          <Button variant="small" icon="pencil" aria-label={`Sửa phòng ${r.code}`} onClick={() => openDialog('room', { id: r.id })} />
        </div> }
      ]} />
    </div> : <Empty title="Thêm ngôi nhà đầu tiên của bạn">Bắt đầu bằng thông tin nhà trọ, sau đó thêm phòng và dịch vụ.</Empty>}
  </>;
}

export function Services() {
  const { data, route, me, isPending, patch, saveRoomSetting, run, openDialog } = useApp();
  const houses = ownHouses(data, me), [houseId, setHouseId] = useState(route.id || houses[0]?.id || ''), [roomId, setRoomId] = useState('');
  const services = data.services.filter(s => s.houseId === houseId), rooms = ownRooms(data, me).filter(r => r.houseId === houseId);
  const selectedRoom = rooms.find(r => r.id === roomId) || rooms[0];
  const houseOptions = houses.map(h => ({ id: h.id, label: [h.name, h.address?.trim()].filter(Boolean).join(' – ') }));
  return <><PageHeader title="Dịch vụ" description="Giá dịch vụ rõ ràng, áp dụng linh hoạt cho từng phòng."><Button variant="primary" icon="plus" disabled={!houseId} onClick={() => openDialog('service', { houseId })}>Thêm dịch vụ</Button></PageHeader>
    <div className="filter-bar">
      <Field label="Nhà trọ" full>
        <select name="houseId" value={houseId} title={houseOptions.find(h => h.id === houseId)?.label}
          onChange={e => { setHouseId(e.target.value); setRoomId(''); }}>
          {houseOptions.map(h => <option key={h.id} value={h.id}>{h.label}</option>)}
        </select>
      </Field>
    </div>
    <div className="service-grid"><Section title="Dịch vụ của nhà"><Table rows={services} columns={[
      { label: 'Dịch vụ', key: 'name' },
      { label: 'Đơn giá', render: s => `${money(s.price)} / ${s.unit}` },
      { label: 'Cách tính', render: s => ({ METERED: 'Theo đồng hồ', PER_ROOM: 'Theo phòng', PER_PERSON: 'Theo người' })[s.method] },
      { label: 'Trạng thái', render: s => <Badge tone={s.active ? 'green' : 'gray'}>{s.active ? 'Đang dùng' : 'Ngừng dùng'}</Badge> },
      { actions: true, render: s => {
        const editLabel = `Sửa dịch vụ ${s.name}`;
        const toggleLabel = `${s.active ? 'Tắt' : 'Bật'} dịch vụ ${s.name}`;
        return <div className="table-actions service-actions">
          <Button variant="small" icon="pencil" title={editLabel} aria-label={editLabel} disabled={isPending('services:' + s.id)}
            onClick={() => openDialog('service', { id: s.id })} />
          <Button variant="small" icon={s.active ? 'toggle-on' : 'toggle-off'} title={toggleLabel}
            role="switch" aria-checked={s.active} aria-label={`Dịch vụ ${s.name}`} disabled={isPending('services:' + s.id)}
            onClick={() => patch('services', s.id, { active: !s.active })} />
        </div>;
      } }
    ]} /></Section><Section title="Áp dụng theo phòng">{selectedRoom ? <><Field label="Chọn phòng"><select value={selectedRoom.id} onChange={e => setRoomId(e.target.value)}>{rooms.map(r => <option key={r.id} value={r.id}>{r.code} · {r.title}</option>)}</select></Field><div className="flat-surface padded service-application">{services.map(s => { const applied = data.roomServices.find(x => x.roomId === selectedRoom.id && x.serviceId === s.id); return <div className="checkbox-row" key={s.id}><input type="checkbox" aria-label={`Áp dụng ${s.name}`} checked={!!applied?.active} disabled={!s.active || isPending('setting:' + selectedRoom.id + ':' + s.id)} onChange={e => { const active = e.target.checked; run(() => saveRoomSetting(selectedRoom.id, s.id, { active })); }} /><div><strong>{s.name}</strong><small>{applied?.override != null ? 'Giá riêng' : 'Theo nhà'} {money(applied?.override ?? s.price)} / {s.unit}</small></div>{applied?.active && <Button variant="small" disabled={isPending('setting:' + selectedRoom.id + ':' + s.id)} onClick={() => openDialog('service-price', { serviceId: s.id, roomId: selectedRoom.id })}>Giá riêng</Button>}</div>; })}</div></> : <Empty title="Chưa có phòng">Thêm phòng trước khi áp dụng dịch vụ.</Empty>}</Section></div></>;
}

function ListingCard({ post, date }) {
  const { room, house, openDialog, navigate } = useApp();
  const r = room(post.roomId);
  const houseName = house(post.houseId)?.name;
  const photo = post.photo || post.images?.[0];
  const view = () => navigate('detail', post.id);
  const hidden = post.status === 'HIDDEN';
  const visibilityTitle = hidden ? 'Khôi phục tin' : 'Ẩn tin đăng';
  const toggleVisibility = () => openDialog('decision', {
    collection: 'posts', id: post.id, status: hidden ? 'APPROVED' : 'HIDDEN', title: visibilityTitle, reason: true,
  });

  return <article className="property-card listing-card" data-post-id={post.id} aria-label={post.title}>
    <div className="property-media">
      <button type="button" className="photo-link" onClick={view} aria-label={'Xem ' + post.title}>
        <img src={asset(photo)} alt="" loading="lazy" onError={e => { e.currentTarget.src = asset(); }} />
      </button>
      <Badge status={post.status} />
      {post.images?.length > 1 && <span className="listing-photo-count">{post.images.length} ảnh</span>}
    </div>
    <div className="property-body">
      <div className="property-location">
        <Icon name="building-2" /><span title={houseName}>{houseName}</span>
        {r?.code && <strong>Phòng {r.code}</strong>}
      </div>
      <h2 className="property-title"><button type="button" onClick={view} title={post.title}>{post.title}</button></h2>
      <div className="property-meta">
        {r?.area != null && <span><Icon name="panel-top" />{r.area} m²</span>}
        {r?.capacity != null && <span><Icon name="users" />{r.capacity} người</span>}
        {post.createdAt && <span title="Ngày tạo"><Icon name="calendar-days" /><time dateTime={post.createdAt}>{date.format(new Date(post.createdAt))}</time></span>}
      </div>
      {post.rejectionReason && <details className="listing-reason"><summary>Lý do từ chối</summary>{post.rejectionReason}</details>}
      <div className="property-foot">
        <div className="price">{r?.price != null ? money(r.price) : '—'}<small> / tháng</small></div>
        <div className="listing-actions">
          <button className="icon-button" type="button" aria-label="Xem tin" title="Xem tin" onClick={view}><Icon name="eye" /></button>
          <button className="icon-button" type="button" aria-label="Sửa tin" title="Sửa tin" onClick={() => openDialog('listing', { id: post.id })}><Icon name="pencil" /></button>
          {(hidden || post.status === 'APPROVED') &&
            <button className="icon-button" type="button" aria-label={visibilityTitle} title={visibilityTitle} onClick={toggleVisibility}>
              <Icon name={hidden ? 'rotate-ccw' : 'eye-off'} />
            </button>}
        </div>
      </div>
    </div>
  </article>;
}

export function Listings() {
  const { data, me, house, openDialog, route, setListQuery, loading } = useApp();
  const resultsRef = useRef(null);
  const { status, houseId = '', roomId = '', createdFrom = '', createdTo = '' } = route.listQuery;
  const houses = ownHouses(data, me);
  const rooms = ownRooms(data, me).filter(r => !houseId || r.houseId === houseId);
  const rows = data.posts.filter(p => p.ownerId === me && isOnListPage(data, p.id));
  const date = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });

  return <>
    <PageHeader title="Tin đăng" description="Quản lý các tin đăng cho thuê.">
      <Button variant="primary" icon="plus" onClick={() => openDialog('listing')}>Tạo tin đăng</Button>
    </PageHeader>
    <div className="filter-bar listing-status">
      <Tabs value={status || 'all'} onChange={value => setListQuery({ status: value === 'all' ? '' : value })}
        items={ [['all', 'Tất cả'], ['APPROVED', 'Đã duyệt'], ['PENDING_REVIEW', 'Chờ duyệt'], ['HIDDEN', 'Đã ẩn'], ['REJECTED', 'Từ chối']] } />
    </div>
    <div className="form-grid listing-filters" aria-label="Bộ lọc tin đăng">
      <Field label="Nhà trọ"><select name="houseId" value={houseId} disabled={loading} onChange={e => setListQuery({ houseId: e.target.value, roomId: '' })}>
        <option value="">Tất cả nhà</option>
        {houses.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
      </select></Field>
      <Field label="Phòng"><select name="roomId" value={roomId} disabled={loading} onChange={e => setListQuery({ roomId: e.target.value })}>
        <option value="">Tất cả phòng</option>
        {rooms.map(r => <option key={r.id} value={r.id}>{house(r.houseId)?.name} · {r.code}</option>)}
      </select></Field>
      <Field label="Ngày tạo từ"><input name="createdFrom" type="date" value={createdFrom} max={createdTo || undefined} onChange={e => setListQuery({ createdFrom: e.target.value, ...(createdTo && e.target.value > createdTo ? { createdTo: '' } : {}) })} /></Field>
      <Field label="Ngày tạo đến"><input name="createdTo" type="date" value={createdTo} min={createdFrom || undefined} onChange={e => setListQuery({ createdTo: e.target.value, ...(createdFrom && e.target.value && e.target.value < createdFrom ? { createdFrom: '' } : {}) })} /></Field>
    </div>
    <div className="listing-search-bar">
      <ListSearch primary clearable label="Tìm kiếm tin đăng" placeholder="Tìm theo tiêu đề, nội dung hoặc mã phòng…" />
      {(houseId || roomId || createdFrom || createdTo) && <Button variant="text-button" icon="rotate-ccw"
        onClick={() => setListQuery({ houseId: '', roomId: '', createdFrom: '', createdTo: '' })}>Xóa lọc nhà, phòng và ngày</Button>}
    </div>
    <div className="listing-results" ref={resultsRef}>
      {rows.length ? <div className="listing-grid">
        {rows.map(post => <ListingCard key={post.id} post={post} date={date} />)}
      </div> : <Empty title="Không có tin đăng phù hợp" />}
      <TablePagination resultsRef={resultsRef} />
    </div>
  </>;
}
export function ViewingProposalActions({ viewing: v }) {
  const { role, me, patch, isPending, openDialog } = useApp();
  if (v.status !== 'PENDING' || (role === 'landlord' ? v.ownerId !== me : v.tenantId !== me)) return null;
  return role === 'landlord' ? <><Button variant="small primary" onClick={() => openDialog('accept-viewing', { id: v.id })}>Chấp nhận</Button><Button variant="small" onClick={() => openDialog('decision', { collection: 'viewingProposals', id: v.id, status: 'REJECTED', title: 'Từ chối đề nghị', reason: true })}>Từ chối</Button></> : <Button variant="small" disabled={isPending('viewingProposals:' + v.id)} onClick={() => patch('viewingProposals', v.id, { status: 'WITHDRAWN' })}>Rút đề nghị</Button>;
}

export function ViewingActions({ viewing: v }) {
  const { role, me, patch, isPending, openDialog } = useApp();
  if (role === 'landlord' ? v.ownerId !== me : v.tenantId !== me) return null;
  function confirmAttendance(outcome) {
    const warning = attendanceWarning(outcome, v);
    if (warning) return openDialog('viewing-warning', warning);
    openDialog('decision', {
      collection: 'viewings', id: v.id,
      status: outcome === 'ATTENDED' ? 'COMPLETED' : 'NO_SHOW',
      title: outcome === 'ATTENDED' ? 'Xác nhận đã xem phòng' : 'Ghi nhận không đến',
    });
  }
  return <>{v.status === 'SCHEDULED' && <>
    {role === 'landlord' && <>
      <Button variant="small primary" onClick={() => confirmAttendance('ATTENDED')}>Đã đến xem</Button>
      <Button variant="small" onClick={() => confirmAttendance('NO_SHOW')}>Không đến</Button>
    </>}
    <Button variant="small" onClick={() => openDialog('decision', { collection: 'viewings', id: v.id, status: 'CANCELLED', title: 'Hủy lịch xem', reason: true })}>Hủy lịch</Button>
  </>}
    {v.status === 'COMPLETED' && v.decision === 'WAITING' && role === 'tenant' && <><Button variant="small primary" disabled={isPending('viewings:' + v.id)} onClick={() => patch('viewings', v.id, { decision: 'AGREED' })}>Đồng ý thuê</Button><Button variant="small" disabled={isPending('viewings:' + v.id)} onClick={() => patch('viewings', v.id, { decision: 'DECLINED' })}>Không thuê</Button></>}
    {v.status === 'COMPLETED' && v.decision === 'AGREED' && role === 'tenant' && <Button variant="small" disabled={isPending('viewings:' + v.id)} onClick={() => patch('viewings', v.id, { decision: 'WITHDRAWN' })}>Rút quyết định thuê</Button>}
    {v.status === 'COMPLETED' && v.decision === 'AGREED' && role === 'landlord' && <Button variant="small primary" onClick={() => openDialog('contract', { viewingId: v.id, roomId: v.roomId })}>Lập hợp đồng</Button>}</>;
}
