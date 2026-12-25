import { useEffect, useRef, useState } from 'react';
import { Pagination } from '../components/ListControls';
import { Avatar, Badge, Button, Icon } from '../components/ui';
import { useApp } from '../context/AppContext';
import { dateLabel, normalize } from '../data/selectors';
import { ViewingActions, ViewingProposalActions } from './Rentals';

const filters = [
  ['', 'Tất cả'], ['SCHEDULED', 'Sắp tới'], ['COMPLETED', 'Đã xem'],
  ['NO_SHOW', 'Vắng mặt'], ['CANCELLED', 'Đã hủy'],
];

function byTime(a, b) {
  return (a.date + a.time).localeCompare(b.date + b.time);
}

function byAppointment(a, b) {
  if (a.status === 'SCHEDULED') return b.status === 'SCHEDULED' ? byTime(a, b) : -1;
  return b.status === 'SCHEDULED' ? 1 : byTime(b, a);
}

function PagedList({ rows, size, resource, empty, children }) {
  const { role } = useApp();
  const resultsRef = useRef(null);
  const [requested, setPage] = useState(1);
  const pages = Math.ceil(rows.length / size);
  const page = Math.min(requested, pages);
  if (!rows.length) return <p className="viewing-empty">{empty}</p>;
  const items = rows.slice((page - 1) * size, page * size).map(children);
  if (pages === 1) return items;
  if (role === 'tenant') return <div className="paged-results viewing-list" ref={resultsRef}>
    {items}
    <Pagination resultsRef={resultsRef} fixedSize resource={resource} onChange={setPage}
      pagination={{ page, pageSize: size, totalPages: pages, totalItems: rows.length }} />
  </div>;
  return <>
    {items}
    <nav aria-label={`Phân trang ${resource}`} className="viewing-pages">
      <Button variant="small" disabled={page === 1} onClick={() => setPage(page - 1)}>Trước</Button>
      <span aria-live="polite">{page} / {pages}</span>
      <Button variant="small" disabled={page === pages} onClick={() => setPage(page + 1)}>Sau</Button>
    </nav>
  </>;
}

function RoomLabel({ row }) {
  return <div className="viewing-room">
    <strong>{row.roomLabel}</strong>
    <span>{row.address || 'Chưa cập nhật địa chỉ'}</span>
  </div>;
}

function Proposal({ row }) {
  const pending = row.status === 'PENDING';
  return <article className={pending ? 'viewing-request' : 'viewing-record'}>
    <RoomLabel row={row} />
    <div className="viewing-meta">
      {pending && <Avatar id={row.peerId} />}
      <strong>{row.peerName}</strong>
      {!pending && <Badge status={row.status} />}
    </div>
    <div className="viewing-meta">
      <Icon name="calendar-days" width="16" height="16" />
      <strong>{row.time}</strong><span>· {dateLabel(row.date)}</span>
    </div>
    {row.reason && <p className="viewing-reason">Lý do: {row.reason}</p>}
    {pending && <div className="viewing-buttons"><ViewingProposalActions viewing={row} /></div>}
  </article>;
}

function Appointment({ row }) {
  const [year, month, day] = row.date.split('-');
  return <article className="viewing-appointment">
    <time className={row.status === 'SCHEDULED' ? 'upcoming' : ''} dateTime={row.date + 'T' + row.time + '+07:00'}>
      <span>Thg {month} · {year}</span>
      <strong>{day}</strong>
      {row.time}
    </time>
    <div>
      <RoomLabel row={row} />
      <div className="viewing-meta">
        <span>{row.peerName}</span>
        <Badge status={row.status}>{row.status === 'COMPLETED' && 'Đã xem'}</Badge>
        {row.status === 'COMPLETED' && row.decision && <Badge status={row.decision} />}
      </div>
      {row.reason && <p className="viewing-reason">Lý do: {row.reason}</p>}
    </div>
    <div className="viewing-buttons"><ViewingActions viewing={row} /></div>
  </article>;
}

function AppointmentPanel({ rows, query }) {
  const [status, setStatus] = useState('');
  const visible = status ? rows.filter(row => row.status === status) : rows;
  const options = filters.map(([value, label]) => ({
    value, label, count: value ? rows.filter(row => row.status === value).length : rows.length,
  }));
  return <section className="viewing-panel viewing-bookings" aria-labelledby="bookings-title">
    <div className="viewing-heading">
      <Icon name="calendar-check" />
      <h2 id="bookings-title">Lịch đã hẹn</h2>
      <span className="viewing-count">{rows.length}</span>
      <select aria-label="Lọc lịch đã hẹn" value={status} onChange={e => setStatus(e.target.value)}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label} ({o.count})</option>)}
      </select>
    </div>
    <div className="viewing-filters" role="group" aria-label="Lọc lịch đã hẹn">
      {options.map(o => <button key={o.value} type="button" aria-pressed={o.value === status}
        onClick={() => setStatus(o.value)}>{o.label}{o.value && ' (' + o.count + ')'}</button>)}
    </div>
    <PagedList key={status + ':' + query} rows={visible} size={4} resource="lịch đã hẹn"
      empty={status || query ? 'Không có lịch hẹn phù hợp.' : 'Chưa có lịch hẹn.'}>
      {row => <Appointment key={row.id} row={row} />}
    </PagedList>
  </section>;
}

export default function Viewings() {
  const { data, role, me, room, house, person, openDialog } = useApp();
  const landlord = role === 'landlord';
  const [search, setSearch] = useState('');
  const query = normalize(search.trim());
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 850px)').matches);
  useEffect(() => {
    const screen = window.matchMedia('(max-width: 850px)');
    const resize = () => setNarrow(screen.matches);
    screen.addEventListener('change', resize);
    return () => screen.removeEventListener('change', resize);
  }, []);

  function matching(list) {
    return list.filter(v => (landlord ? v.ownerId : v.tenantId) === me).map(v => {
      const r = room(v.roomId);
      const h = house(r?.houseId || String(v.houseId));
      const peerId = landlord ? v.tenantId : v.ownerId;
      const roomLabel = (h?.name || 'Nhà trọ') + ' · Phòng ' + (r?.code || v.roomId);
      return { ...v, peerId, peerName: person(peerId).name, roomLabel, address: h?.address };
    }).filter(v => !query || normalize([v.roomLabel, v.address, v.peerName].join(' ')).includes(query));
  }
  const proposals = matching(data.viewingProposals);
  const pending = proposals.filter(v => v.status === 'PENDING').sort(byTime);
  const history = proposals.filter(v => v.status !== 'PENDING').sort((a, b) => byTime(b, a));
  const appointments = matching(data.viewings).sort(byAppointment);

  return <div className="viewing-page">
    <div className="viewing-toolbar">
      <h1>Lịch xem phòng</h1>
      <label className="viewing-search">
        <Icon name="search" width="17" height="17" />
        <input type="search" aria-label="Tìm theo nhà trọ, phòng, địa chỉ hoặc người hẹn"
          placeholder={landlord ? 'Tìm phòng hoặc người thuê' : 'Tìm phòng hoặc chủ trọ'}
          value={search} onChange={e => setSearch(e.target.value)} />
      </label>
      {landlord && <Button variant="primary" icon="plus" onClick={() => openDialog('viewing')}>Tạo lịch xem</Button>}
    </div>
    <div className="viewing-columns">
      <section className="viewing-panel viewing-proposals" aria-labelledby="proposals-title">
        <div className="viewing-heading">
          <Icon name="inbox" />
          <h2 id="proposals-title">Đề nghị lịch xem</h2>
          <Badge status="PENDING">{pending.length} chờ duyệt</Badge>
        </div>
        <PagedList key={query + ':' + narrow} rows={pending} size={narrow ? 1 : 3} resource="đề nghị"
          empty={query ? 'Không có đề nghị chờ duyệt phù hợp.' : 'Không có đề nghị chờ duyệt.'}>
          {row => <Proposal key={row.id} row={row} />}
        </PagedList>
        {history.length > 0 && <details className="viewing-history">
          <summary><Icon name="rotate-ccw" width="16" height="16" />Lịch sử đề nghị ({history.length})<Icon name="chevron-down" width="16" height="16" /></summary>
          <PagedList key={query} rows={history} size={3} resource="đề nghị trước đây">
            {row => <Proposal key={row.id} row={row} />}
          </PagedList>
        </details>}
      </section>
      <AppointmentPanel rows={appointments} query={query} />
    </div>
  </div>;
}
