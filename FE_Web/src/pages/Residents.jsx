import { useEffect, useRef, useState } from 'react';
import { filterResidents, preferredHouse, residentStatuses, searchResidentHouses } from '../../../shared/api/residents.ts';
import { useApp } from '../context/AppContext';
import { allPages, exportResidents, list, memberData } from '../data/api';
import { dateLabel } from '../data/selectors';
import { Badge, Button, Empty, Icon } from '../components/ui';
import { LandlordJoinActions } from '../components/OccupantJoinRequests';

function HousePicker({ houses, house, select }) {
  const input = useRef(null);
  const [query, setQuery] = useState(null);
  const [active, setActive] = useState(-1);
  const open = query !== null;
  const matches = open ? searchResidentHouses(houses, query) : [];
  const current = [house.name, house.address].filter(Boolean).join(' · ');

  function choose(item) {
    select(item.id);
    input.current.blur();
  }

  function handleKey(event) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      input.current.blur();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const item = matches[active] ?? (query?.trim() ? matches[0] : house);
      if (item) choose(item);
    } else if (matches.length && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      const next = event.key === 'ArrowDown' ? (active + 1) % matches.length
        : active <= 0 ? matches.length - 1 : active - 1;
      setActive(next);
      document.getElementById('resident-house-' + next)?.scrollIntoView({ block: 'nearest' });
    }
  }

  return <div className="resident-house">
    <label htmlFor="residents-house"><Icon name={open ? 'search' : 'building-2'} /> Nhà trọ</label>
    <input id="residents-house" ref={input} role="combobox" autoComplete="off"
      aria-expanded={open} aria-autocomplete="list" aria-controls={open ? 'resident-houses' : undefined}
      aria-activedescendant={matches[active] ? 'resident-house-' + active : undefined}
      placeholder="Tìm theo tên hoặc địa chỉ" value={query ?? current} title={current}
      onFocus={() => setQuery('')} onBlur={() => { setQuery(null); setActive(-1); }}
      onChange={e => { setQuery(e.target.value); setActive(-1); }} onKeyDown={handleKey} />
    <button type="button" tabIndex={-1} aria-label={open ? 'Đóng danh sách nhà' : 'Chọn nhà trọ'}
      onMouseDown={e => e.preventDefault()} onClick={() => open ? input.current.blur() : input.current.focus()}>
      <Icon name="chevron-down" />
    </button>
    {open && <div className="resident-house-options" id="resident-houses" role="listbox" aria-label="Nhà trọ"
      onMouseDown={e => e.preventDefault()}>
      {matches.map((item, i) => <div key={item.id} id={'resident-house-' + i} role="option"
        aria-selected={item.id === house.id} className={active === i ? 'highlighted' : ''}
        onClick={() => choose(item)}>
        <strong>{item.name}</strong>
        {item.pending.length > 0 && <span>{item.pending.length} cần xử lý</span>}
        {item.address && <small>{item.address}</small>}
      </div>)}
      {!matches.length && <div role="status">Không tìm thấy nhà trọ phù hợp.</div>}
    </div>}
  </div>;
}

function Pager({ page, pages, change, label }) {
  if (pages < 2) return null;
  return <nav className="resident-pager" aria-label={label}>
    <Button variant="small" disabled={page <= 1} onClick={() => change(page - 1)}>Trước</Button>
    <span aria-live="polite">Trang {page} / {pages}</span>
    <Button variant="small" disabled={page >= pages} onClick={() => change(page + 1)}>Sau</Button>
  </nav>;
}

function RequestList({ rows, history = false }) {
  const { person, contract, room } = useApp();
  const [requested, setPage] = useState(1);
  const [compact, setCompact] = useState(() => window.matchMedia('(max-width: 950px)').matches);
  useEffect(() => {
    const screen = window.matchMedia('(max-width: 950px)');
    const resize = () => { setCompact(screen.matches); setPage(1); };
    screen.addEventListener('change', resize);
    return () => screen.removeEventListener('change', resize);
  }, []);
  const size = compact && !history ? 1 : 3;
  const pages = Math.ceil(rows.length / size);
  const page = Math.min(pages, requested);
  if (!rows.length) return <p className="resident-empty">Không có yêu cầu cần xử lý tại nhà này.</p>;
  return <>
    {rows.slice((page - 1) * size, page * size).map(j => {
      const c = contract(j.contractId);
      const code = j.roomCode || room(c?.roomId)?.code;
      const status = { PENDING_LANDLORD: 'Chờ duyệt', APPROVED: 'Đang giữ chỗ', COMPLETED: 'Đã vào ở', EXPIRED: 'Hết hạn' }[j.status];
      return <article key={j.id} className="resident-request">
        <div className="resident-request-head">
          <strong>{j.applicantName || person(j.applicantId).name}</strong>
          <Badge status={j.status}>{status}</Badge>
        </div>
        <div>{code && <b>Phòng {code} · </b>}{j.contractNumber || c?.number || '#' + j.contractId}</div>
        <div className="resident-request-date"><Icon name="calendar-days" /> Dự kiến vào ở {dateLabel(j.plannedMoveInDate)}</div>
        {j.message && (j.message.length > 100
          ? <details className="resident-message"><summary>Lời nhắn</summary><p>{j.message}</p></details>
          : <p>{j.message}</p>)}
        {j.rejectionReason && <p>Lý do từ chối: {j.rejectionReason}</p>}
        {!history && <LandlordJoinActions request={j} />}
      </article>;
    })}
    <Pager page={page} pages={pages} change={setPage} label={history ? 'Lịch sử yêu cầu' : 'Yêu cầu vào ở'} />
  </>;
}

function JoinPanel({ house }) {
  return <section className="resident-panel resident-joins" aria-labelledby="resident-joins-title">
    <div className="resident-heading">
      <Icon name="inbox" /><h2 id="resident-joins-title">Yêu cầu vào ở</h2>
      <span>{house.pending.length} cần xử lý</span>
    </div>
    <RequestList rows={house.pending} />
    {house.history.length > 0 && <details className="resident-history">
      <summary>Lịch sử yêu cầu ({house.history.length})<Icon name="chevron-down" /></summary>
      <RequestList rows={house.history} history />
    </details>}
  </section>;
}

function ResidentRow({ member: m }) {
  const { openDialog } = useApp();
  const planned = m.status === 'PLANNED';
  return <article className="resident-row">
    <div className="resident-person">
      <span className="avatar" aria-hidden="true">{m.name?.trim().split(/\s+/).slice(-2).map(w => w[0]).join('').toUpperCase()}</span>
      <div><strong>{m.name}</strong><small>{m.representative ? 'Đại diện hợp đồng' : 'Thành viên'}</small></div>
    </div>
    <div><strong>Phòng {m.roomCode || '—'}</strong><small>{m.contractNumber}</small></div>
    <div className="resident-dates">
      <Badge status={m.status}>{({ ACTIVE: 'Đang ở', PLANNED: 'Chờ vào ở', LEFT: 'Đã rời phòng' })[m.status]}</Badge>
      <small>{planned ? 'Dự kiến ' + dateLabel(m.plannedMoveInDate) : 'Vào ở ' + dateLabel(m.moveIn)}</small>
      {m.moveOut && <small>Rời phòng {dateLabel(m.moveOut)}</small>}
    </div>
    <div className="resident-actions">
      {m.status === 'ACTIVE' && <Button variant="small" onClick={() => openDialog('move-out', { id: m.id, contractId: m.contractId })}>Ghi nhận rời phòng</Button>}
      {planned && <Button variant="small primary" onClick={() => openDialog('move-in', { id: m.contractId })}>Xác nhận vào ở</Button>}
    </div>
    {m.identity && <details className="resident-identity"><summary>Giấy tờ</summary>{m.identity}</details>}
  </article>;
}

function ResidentList({ house }) {
  const { data } = useApp();
  const [members, setMembers] = useState();
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [status, setStatus] = useState('ACTIVE');
  const [search, setSearch] = useState('');
  const [requested, setPage] = useState(1);
  const [size, setSize] = useState(10);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setError('');
    allPages('/residents?' + new URLSearchParams({ houseId: house.id, pageSize: '100' }), { signal })
      .then(response => { if (!signal.aborted) setMembers(list(response).map(memberData)); })
      .catch(e => { if (!signal.aborted) setError(e.message); });
    return () => controller.abort();
  }, [house.id, data, retry]);

  const rows = filterResidents(house, members || [], status, search);
  const pages = Math.ceil(rows.length / size);
  const page = Math.min(requested, pages);
  return <section className="resident-panel resident-list" aria-labelledby="resident-list-title">
    <div className="resident-heading">
      <Icon name="users" /><h2 id="resident-list-title">Danh sách người ở</h2>
      {members && !error && <span>{rows.length}</span>}
      <label className="resident-search">
        <Icon name="search" />
        <input type="search" aria-label="Tìm người ở" placeholder="Tên, phòng, mã HĐ…" value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }} />
      </label>
    </div>
    <div className="resident-tabs" role="group" aria-label="Trạng thái người ở">
      {residentStatuses.map(([value, label]) => <button type="button" key={value} aria-pressed={status === value}
        onClick={() => { setStatus(value); setPage(1); }}>{label}</button>)}
    </div>
    {error ? <div role="alert" className="resident-empty">{error} <Button variant="small" onClick={() => setRetry(retry + 1)}>Thử lại</Button></div>
      : !members ? <p className="resident-empty" role="status">Đang tải người ở…</p>
      : !rows.length ? <p className="resident-empty">{search.trim() ? 'Không tìm thấy người ở phù hợp.' : 'Nhà này chưa có người ở thuộc nhóm đã chọn.'}</p>
      : rows.slice((page - 1) * size, page * size).map(m => <ResidentRow key={m.id} member={m} />)}
    {rows.length > 10 && <div className="resident-list-footer">
      <label>Số dòng <select aria-label="Số dòng mỗi trang" value={size} onChange={e => { setSize(Number(e.target.value)); setPage(1); }}>
        {[10, 20, 50, 100].map(n => <option key={n}>{n}</option>)}
      </select></label>
      <Pager page={page} pages={pages} change={setPage} label="Danh sách người ở" />
    </div>}
  </section>;
}

export default function Residents() {
  const { data, run, loading, loadError, navigate } = useApp();
  const [selected, setSelected] = useState();
  const [exporting, setExporting] = useState(false);
  const houses = data.residentHouses || [];
  const house = preferredHouse(houses, selected);
  useEffect(() => {
    if (!loading && house) setSelected(house.id);
  }, [loading, house?.id]);
  async function download() {
    setExporting(true);
    try { await run(() => exportResidents(house.id), 'Đã xuất danh sách người đang ở tại ' + house.name + '.'); }
    finally { setExporting(false); }
  }
  if (loadError || data.errors.some(e => ['/houses', '/contracts', '/occupant-join-requests'].includes(e.path)))
    return <h1>Người ở</h1>;
  if (!house) return <><h1>Người ở</h1>{!loading && <Empty title="Chưa có nhà trọ" icon="building-2"
    action={<Button variant="primary" onClick={() => navigate('properties')}>Nhà &amp; phòng</Button>}>Thêm nhà trọ để quản lý người ở và yêu cầu vào ở.</Empty>}</>;
  return <div className="resident-page">
    <h1>Người ở</h1>
    <div className="resident-toolbar">
      <HousePicker houses={houses} house={house} select={setSelected} />
      <Button variant="primary" icon="download" disabled={exporting} onClick={download}
        title={'Xuất người đang ở tại ' + house.name}>{exporting ? 'Đang xuất…' : 'Xuất danh sách'}</Button>
    </div>
    <div className="resident-columns" key={house.id}>
      <ResidentList house={house} />
      <JoinPanel house={house} />
    </div>
  </div>;
}
