import { useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { PostContent } from '../components/PostContent';
import { SearchChoice } from '../components/SearchChoice';
import { ListSearch, TablePagination } from '../components/ListControls';
import { isOnListPage, send } from '../data/api';
import { asset, dateLabel, houseVerified, money, ownHouses, ownRooms, shortMoney } from '../data/selectors';
import { Avatar, Badge, Button, Empty, Field, Icon, PageHeader, Section, Table, Tabs } from '../components/ui';

export function RoomDetail() {
  const { data, route, role, me, room, house, person, navigate, toggleFavorite, startChat, openDialog, notify } = useApp();
  const [tab, setTab] = useState('overview');
  const p = route.view === 'detail' ? data.posts.find(p => p.id === route.id) : null;
  const r = room(p?.roomId || route.id), h = house(r?.houseId);
  if (!r || !h || (role === 'landlord' && h.ownerId !== me) || (role === 'tenant' && (p?.status !== 'APPROVED' && !data.posts.some(p => p.roomId === r.id && p.status === 'APPROVED')))) return <Empty title="Không tìm thấy phòng" action={<Button onClick={() => navigate(role === 'tenant' ? 'discover' : 'properties')}>Quay lại danh sách</Button>}>Phòng hoặc tin đăng này hiện không khả dụng.</Empty>;
  const saved = p && data.favorites.includes(p.id);
  const stay = data.contracts.filter(c => c.roomId === r.id).flatMap(c => c.members.map(m => ({ ...m, contractId: c.id }))).find(m => m.tenantId === me && ['ACTIVE', 'LEFT'].includes(m.status));
  const services = role !== 'landlord' ? data.publicServices.map(s => ({ ...s, price: s.effectiveUnitPrice ?? s.unitPrice })) : data.roomServices.filter(s => s.roomId === r.id && s.active).map(s => ({ ...data.services.find(x => x.id === s.serviceId), override: s.override })).filter(s => s.active);
  const chat = () => startChat(p?.id || data.posts.find(p => p.roomId === r.id)?.id);
  return <><PageHeader title={p?.title || r.title} description={`${r.code} · ${h.address}`}><Button icon="arrow-left" onClick={() => navigate(role === 'tenant' ? 'discover' : 'properties')}>Danh sách</Button>{role === 'landlord' && <Button icon="pencil" onClick={() => openDialog('room', { id: r.id })}>Sửa phòng</Button>}{role === 'tenant' && p && <Button icon="heart" aria-pressed={saved} onClick={() => toggleFavorite(p.id)}>{saved ? 'Đã lưu' : 'Lưu tin'}</Button>}</PageHeader>
    <div className="detail-layout"><div>
      {p?.photo && <img className="detail-image" src={asset(p.photo)} alt={p.title || r.title} />}
      <div className="detail-info"><div><span className="muted tiny">Diện tích</span><strong>{r.area} m²</strong></div><div><span className="muted tiny">Sức chứa</span><strong>{r.capacity} người</strong></div><div><span className="muted tiny">Khoảng cách</span><strong>{r.distance == null ? 'Chưa có' : `${r.distance} km`}</strong></div></div>{route.view === 'room-detail' && <div className="section-bar"><Tabs value={tab} onChange={setTab} items={role === 'landlord' ? [['overview', 'Tổng quan'], ['posts', 'Tin đăng'], ['residents', 'Người ở'], ['services', 'Dịch vụ']] : [['overview', 'Tổng quan'], ['posts', 'Tin đăng'], ['services', 'Dịch vụ']]} /></div>}{tab === 'overview' && <><Section title="Về căn phòng này"><PostContent content={p?.description || r.description} /><p className="muted tiny">{h.name} · {h.address}</p></Section><Section title="Những tiện ích dành cho bạn"><div className="amenity-list">{(p?.amenities || r.amenities).map(a => <span key={a}>{a}</span>)}</div></Section></>}{(tab === 'overview' || tab === 'services') && <Section title="Dịch vụ áp dụng"><div className="flat-surface padded">{services.length ? services.map(s => <div className="list-row" key={s.id}><strong>{s.name}</strong><span>{money(s.override ?? s.price)} / {s.unit}</span></div>) : <Empty title="Chưa có dịch vụ" />}</div></Section>}{tab === 'overview' && <Section title="Đánh giá phòng" action={stay && <Button onClick={() => openDialog('review', { roomId: r.id, contractId: stay.contractId, memberId: stay.id })}>Viết đánh giá</Button>}><div className="flat-surface padded">{data.reviews.map(v => <div className="list-row" key={v.id}><div><strong>{v.reviewerDisplayName} · {v.rating}/5</strong><p>{v.content}</p></div>{role === 'admin' && <Button onClick={() => openDialog('moderate-review', { id: v.id })}>Ẩn đánh giá</Button>}</div>)}{!data.reviews.length && <Empty title="Chưa có đánh giá" />}</div></Section>}{tab === 'posts' && <Section title="Tin đăng của phòng" action={role === 'landlord' && <Button variant="primary" icon="plus" onClick={() => openDialog('listing', { roomId: r.id })}>Tạo tin</Button>}><Table rows={data.posts.filter(post => post.roomId === r.id && (role !== 'tenant' || post.status === 'APPROVED'))} columns={[{ label: 'Tiêu đề', key: 'title' }, { label: 'Trạng thái', render: p => <Badge status={p.status} /> }, { actions: true, render: p => <Button variant="small" onClick={() => navigate('detail', p.id)}>Xem tin</Button> }]} /></Section>}{tab === 'residents' && <Section title="Người đang ở"><div className="flat-surface padded">{data.contracts.filter(c => c.roomId === r.id).flatMap(c => c.members.filter(m => m.status === 'ACTIVE')).map(m => <div className="list-row" key={m.id}><div><strong>{m.name}</strong><small>Vào ở {dateLabel(m.moveIn)}</small></div><Badge status="ACTIVE" /></div>)}</div></Section>}</div><aside className="detail-sidebar"><div className="eyebrow">Không gian của bạn</div><div className="price">{shortMoney(r.price)}<small> / tháng</small></div><p className="muted tiny">Tiền cọc {money(r.deposit)}</p><Badge status={r.status} /><div className="list-row"><Avatar id={h.ownerId} /><div className="owner-copy"><strong>{person(h.ownerId).name}</strong><small>Chủ trọ · {h.name}</small></div></div>{role === 'tenant' && <div className="stack"><Button variant="primary" icon="message-circle" onClick={chat}>Nhắn tin với chủ trọ</Button><Button icon="calendar-plus" disabled={r.status !== 'AVAILABLE'} onClick={() => openDialog('viewing', { roomId: r.id, postId: p?.id })}>Đề nghị lịch xem</Button><Button icon="share-2" onClick={() => openDialog('share-post', { postId: p?.id || data.posts.find(p => p.roomId === r.id)?.id })}>Chia sẻ cho bạn ghép</Button><Button variant="text-button" icon="flag" onClick={() => openDialog('report', { postId: p?.id, roomId: r.id })}>Báo cáo tin đăng</Button></div>}</aside></div></>;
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
  const { data, route, me, busy, patch, execute, run, openDialog } = useApp();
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
          <Button variant="small" icon="pencil" title={editLabel} aria-label={editLabel}
            onClick={() => openDialog('service', { id: s.id })} />
          <Button variant="small" icon={s.active ? 'toggle-on' : 'toggle-off'} title={toggleLabel}
            role="switch" aria-checked={s.active} aria-label={`Dịch vụ ${s.name}`} disabled={busy}
            onClick={() => patch('services', s.id, { active: !s.active })} />
        </div>;
      } }
    ]} /></Section><Section title="Áp dụng theo phòng">{selectedRoom ? <><Field label="Chọn phòng"><select value={selectedRoom.id} onChange={e => setRoomId(e.target.value)}>{rooms.map(r => <option key={r.id} value={r.id}>{r.code} · {r.title}</option>)}</select></Field><div className="flat-surface padded service-application">{services.map(s => { const applied = data.roomServices.find(x => x.roomId === selectedRoom.id && x.serviceId === s.id); return <div className="checkbox-row" key={s.id}><input type="checkbox" aria-label={`Áp dụng ${s.name}`} checked={!!applied?.active} disabled={!s.active} onChange={e => { const active = e.target.checked; run(() => execute(() => send(`/rooms/${selectedRoom.id}/service-settings/${s.id}`, { active }, 'PUT'))); }} /><div><strong>{s.name}</strong><small>{applied?.override != null ? 'Giá riêng' : 'Theo nhà'} {money(applied?.override ?? s.price)} / {s.unit}</small></div>{applied?.active && <Button variant="small" onClick={() => openDialog('service-price', { serviceId: s.id, roomId: selectedRoom.id })}>Giá riêng</Button>}</div>; })}</div></> : <Empty title="Chưa có phòng">Thêm phòng trước khi áp dụng dịch vụ.</Empty>}</Section></div></>;
}

export function Listings() {
  const { data, me, room, house, openDialog, navigate, route, setListQuery, loading } = useApp();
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
      <Table rows={rows} empty="Không có tin đăng phù hợp" columns={[
        { label: 'Tin đăng', render: p => <div className="room-row"><img src={asset(p.photo)} alt="" /><div><strong>{p.title}</strong><span className="cell-sub">{house(p.houseId)?.name} · {room(p.roomId)?.code}</span></div></div> },
        { label: 'Ngày tạo', render: p => p.createdAt ? date.format(new Date(p.createdAt)) : '—' },
        { label: 'Giá thuê', render: p => money(room(p.roomId)?.price) },
        { label: 'Trạng thái', render: p => <><Badge status={p.status} />{p.rejectionReason && <span className="cell-sub">{p.rejectionReason}</span>}</> },
        { actions: true, render: p => <div className="table-actions"><Button variant="small" onClick={() => navigate('detail', p.id)}>Xem</Button><Button variant="small" onClick={() => openDialog('listing', { id: p.id })}>Sửa</Button>{p.status === 'APPROVED' && <Button variant="small" onClick={() => openDialog('decision', { collection: 'posts', id: p.id, status: 'HIDDEN', title: 'Ẩn tin đăng', reason: true })}>Ẩn</Button>}{p.status === 'HIDDEN' && <Button variant="small" onClick={() => openDialog('decision', { collection: 'posts', id: p.id, status: 'APPROVED', title: 'Khôi phục tin', reason: true })}>Khôi phục</Button>}</div> },
      ]} />
      <TablePagination resultsRef={resultsRef} />
    </div>
  </>;
}
export function ViewingProposalActions({ viewing: v }) {
  const { role, me, patch, openDialog } = useApp();
  if (v.status !== 'PENDING' || (role === 'landlord' ? v.ownerId !== me : v.tenantId !== me)) return null;
  return role === 'landlord' ? <><Button variant="small primary" onClick={() => openDialog('accept-viewing', { id: v.id })}>Chấp nhận</Button><Button variant="small" onClick={() => openDialog('decision', { collection: 'viewingProposals', id: v.id, status: 'REJECTED', title: 'Từ chối đề nghị', reason: true })}>Từ chối</Button></> : <Button variant="small" onClick={() => patch('viewingProposals', v.id, { status: 'WITHDRAWN' })}>Rút đề nghị</Button>;
}

export function ViewingActions({ viewing: v }) {
  const { role, me, patch, openDialog } = useApp();
  if (role === 'landlord' ? v.ownerId !== me : v.tenantId !== me) return null;
  return <>{v.status === 'SCHEDULED' && <>{role === 'landlord' && <><Button variant="small primary" onClick={() => openDialog('decision', { collection: 'viewings', id: v.id, status: 'COMPLETED', title: 'Xác nhận đã xem phòng' })}>Đã đến xem</Button><Button variant="small" onClick={() => openDialog('decision', { collection: 'viewings', id: v.id, status: 'NO_SHOW', title: 'Ghi nhận không đến' })}>Không đến</Button></>}<Button variant="small" onClick={() => openDialog('decision', { collection: 'viewings', id: v.id, status: 'CANCELLED', title: 'Hủy lịch xem', reason: true })}>Hủy lịch</Button></>}
    {v.status === 'COMPLETED' && v.decision === 'WAITING' && role === 'tenant' && <><Button variant="small primary" onClick={() => patch('viewings', v.id, { decision: 'AGREED' })}>Đồng ý thuê</Button><Button variant="small" onClick={() => patch('viewings', v.id, { decision: 'DECLINED' })}>Không thuê</Button></>}
    {v.status === 'COMPLETED' && v.decision === 'AGREED' && role === 'tenant' && <Button variant="small" onClick={() => patch('viewings', v.id, { decision: 'WITHDRAWN' })}>Rút quyết định thuê</Button>}
    {v.status === 'COMPLETED' && v.decision === 'AGREED' && role === 'landlord' && <Button variant="small primary" onClick={() => openDialog('contract', { viewingId: v.id, roomId: v.roomId })}>Lập hợp đồng</Button>}</>;
}

export function Viewings() {
  const { data, route, role, me, room, person, openDialog, setListQuery } = useApp();
  const tab = route.listQuery.status || 'all';
  const visible = list => list.filter(v => role === 'landlord' ? v.ownerId === me : v.tenantId === me);
  const proposals = visible(data.viewingProposals);
  const rows = visible(data.viewings);
  return <><PageHeader title="Lịch xem phòng" description="Một cuộc hẹn nhỏ, một khởi đầu mới.">{role === 'landlord' && <Button variant="primary" icon="plus" onClick={() => openDialog('viewing')}>Tạo lịch xem</Button>}</PageHeader>{proposals.length > 0 && <Section title="Đề nghị lịch xem"><Table rows={proposals} columns={[{ label: 'Phòng', render: v => room(v.roomId)?.code }, { label: 'Lịch đề nghị', render: v => `${v.time} · ${dateLabel(v.date)}` }, { label: 'Người thuê', render: v => person(v.tenantId).name }, { label: 'Trạng thái', render: v => <Badge status={v.status} /> }, { actions: true, render: v => <div className="table-actions"><ViewingProposalActions viewing={v} /></div> }]} /></Section>}<div className="filter-bar"><Tabs value={tab} onChange={value => setListQuery({ status: value === 'all' ? '' : value })} items={ [['all', 'Tất cả'], ['SCHEDULED', 'Sắp tới'], ['COMPLETED', 'Đã xem'], ['CANCELLED', 'Đã hủy']] } /></div><Table rows={rows} columns={[{ label: 'Phòng', render: v => <><strong>{room(v.roomId)?.code}</strong><span className="cell-sub">{room(v.roomId)?.title}</span></> }, { label: 'Thời gian', render: v => <><strong>{v.time}</strong><span className="cell-sub">{dateLabel(v.date)}</span></> }, { label: role === 'landlord' ? 'Người thuê' : 'Chủ trọ', render: v => person(role === 'landlord' ? v.tenantId : v.ownerId).name }, { label: 'Trạng thái', render: v => <><Badge status={v.status} />{v.status === 'COMPLETED' && <span className="cell-sub"><Badge status={v.decision} /></span>}{v.reason && <span className="cell-sub">{v.reason}</span>}</> }, { actions: true, render: v => <div className="table-actions"><ViewingActions viewing={v} /></div> }]} /></>;
}
