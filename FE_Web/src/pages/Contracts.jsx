import { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { isOnListPage } from '../data/api';
import { contractLocation, dateLabel, money, visibleContracts } from '../data/selectors';
import { useOccupantJoinRequests } from '../components/OccupantJoinRequests';
import ListControls, { ListSearch, TablePagination } from '../components/ListControls';
import { Badge, Button, Icon, PageHeader, Table, Tabs } from '../components/ui';

const changeTypes = { RENEWAL: 'Gia hạn hợp đồng', TRANSFER: 'Chuyển phòng', TERMINATION: 'Kết thúc hợp đồng' };
const changeStates = {
  PENDING: 'Chờ chủ trọ duyệt', APPROVED_WAITING_CONFIRMATION: 'Chờ người thuê xác nhận',
  READY_TO_APPLY: 'Đủ xác nhận · Chờ áp dụng', COMPLETED: 'Đã áp dụng', EXPIRED: 'Hết hạn',
};
const openChanges = ['PENDING', 'APPROVED_WAITING_CONFIRMATION', 'READY_TO_APPLY'];
const openJoins = ['PENDING_CONSENT', 'PENDING_LANDLORD', 'APPROVED'];

function RequestGroup({ title, icon, rows, pending, children, empty, note }) {
  const [expanded, setExpanded] = useState(false);
  const current = rows.filter(row => pending.includes(row.status));
  const history = rows.filter(row => !pending.includes(row.status));
  const ordered = [...current, ...history];
  return <section className="contract-requests">
    <h2><Icon name={icon} />{title}<span>{rows.length}</span></h2>
    {note && <small>{note}</small>}
    {!rows.length && <p>{empty}</p>}
    {(expanded ? ordered : ordered.slice(0, 1)).map(children)}
    {rows.length > 1 && <button type="button" className="contract-expand" aria-expanded={expanded}
      onClick={() => setExpanded(!expanded)}>
      {expanded ? 'Thu gọn' : 'Xem thêm ' + (rows.length - 1) + ' yêu cầu'}<Icon name="chevron-down" />
    </button>}
  </section>;
}

function ContractRequests({ contracts, changes }) {
  const { role, me, room, house, person, openDialog, data, route } = useApp();
  const { landlord, requests, actions } = useOccupantJoinRequests();
  const scoped = route.listQuery.q || route.listQuery.status || data.pagination?.totalPages > 1;
  return <aside className="contract-sidebar" aria-label="Yêu cầu liên quan">
    <RequestGroup title={landlord ? 'Yêu cầu vào ở' : 'Yêu cầu và lời mời vào ở'} icon="users"
      rows={requests} pending={openJoins} empty="Chưa có yêu cầu vào ở.">
      {j => {
        const contract = contracts.find(c => c.id === j.contractId);
        const location = contractLocation(contract || j, room, house);
        const status = {
          PENDING_CONSENT: j.representativeConsented ? 'Chờ người được mời' : 'Chờ các bên đồng ý',
          PENDING_LANDLORD: 'Chờ duyệt', APPROVED: 'Đang giữ chỗ', COMPLETED: 'Đã vào ở', EXPIRED: 'Hết hạn',
        }[j.status];
        return <article key={j.id}>
          <header><strong>{j.applicantName || person(j.applicantId).name}</strong><Badge status={j.status}>{status}</Badge></header>
          <div>{j.contractNumber || contract?.number || '#' + j.contractId}<small>{location}</small></div>
          <div className="contract-date"><Icon name="calendar-days" />Dự kiến vào ở {dateLabel(j.plannedMoveInDate)}</div>
          {j.message && <p>{j.message}</p>}
          {j.rejectionReason && <p>Lý do từ chối: {j.rejectionReason}</p>}
          {actions(j)}
        </article>;
      }}
    </RequestGroup>
    <RequestGroup title="Thay đổi hợp đồng" icon="file-text" rows={changes} pending={openChanges}
      empty="Chưa có yêu cầu thay đổi." note={scoped ? 'Theo các hợp đồng trên trang này' : ''}>
      {change => {
        const contract = contracts.find(c => c.id === change.contractId);
        return <article key={change.id}>
          <header><strong>{changeTypes[change.type] || 'Thay đổi hợp đồng'}</strong>
            <Badge status={change.status}>{changeStates[change.status]}</Badge></header>
          <div>{contract.number}<small>{contractLocation(contract, room, house)}</small></div>
          <div className="contract-date"><Icon name="calendar-days" />Ngày hiệu lực {dateLabel(change.effective)}</div>
          {change.note && <p>{change.note}</p>}
          {change.newEndDate && <p>Kết thúc mới {dateLabel(change.newEndDate)}</p>}
          <div className="table-actions">
            <Button variant="small" onClick={() => openDialog('review-change', { id: change.id })}>Xem phương án</Button>
            {landlord && change.status === 'PENDING' && <Button variant="small" onClick={() => openDialog('decision', { collection: 'changeRequests', id: change.id, status: 'REJECTED', title: 'Từ chối yêu cầu', reason: true })}>Từ chối</Button>}
            {role === 'tenant' && change.requestedById === me && openChanges.includes(change.status) && <Button variant="small" onClick={() => openDialog('cancel-change', { id: change.id })}>Rút đề nghị</Button>}
          </div>
        </article>;
      }}
    </RequestGroup>
  </aside>;
}

export default function Contracts() {
  const resultsRef = useRef(null);
  const { data, route, role, me, room, house, person, openDialog, setListQuery } = useApp();
  const contracts = visibleContracts(data, me, role);
  const rows = contracts.filter(contract => isOnListPage(data, contract.id));
  const current = contracts.find(contract => contract.status === 'ACTIVE' && contract.tenantId === me)
    || contracts.find(contract => contract.status === 'ACTIVE' && contract.members.some(m => m.tenantId === me && m.status === 'ACTIVE'));
  const currentAddress = current?.houseAddress || house(current?.houseId || room(current?.roomId)?.houseId)?.address;
  const changes = data.changeRequests.filter(change => rows.some(contract => contract.id === change.contractId));
  const linkedContractId = contracts.find(contract => contract.id === route.id)?.id;

  useEffect(() => {
    if (linkedContractId) openDialog('contract-detail', { id: linkedContractId });
  }, [linkedContractId, openDialog]);

  return <div className="contracts-page">
    <PageHeader title="Hợp đồng thuê trọ">
      {role === 'landlord' && <>
        <Button icon="plus" variant="primary" onClick={() => openDialog('contract')}>Lập từ lịch đã xem</Button>
        <Button onClick={() => openDialog('contract-templates')}>Xem mẫu hợp đồng</Button>
        <Button onClick={() => openDialog('paper-import')}>Nhập hợp đồng giấy</Button>
      </>}
    </PageHeader>
    {role === 'tenant' && current && (
      <div className="rental-summary">
        <span className="quick-icon"><Icon name="home" /></span>
        <div className="rental-location">
          <span className="eyebrow">Ngôi nhà hiện tại của bạn</span>
          <h2>{contractLocation(current, room, house)}</h2>
          {currentAddress && <p>{currentAddress}</p>}
          <button type="button" className="rental-contract"
            aria-label={`Xem hợp đồng đang hiệu lực ${current.number}`}
            onClick={() => openDialog('contract-detail', { id: current.id })}>
            Xem hợp đồng {current.number}<Icon name="chevron-right" />
          </button>
        </div>
        <Badge status="ACTIVE" />
        {current.tenantId === me && <Button onClick={() => openDialog('join', { id: current.id })}>Mời người ở ghép vào phòng</Button>}
      </div>
    )}
    <div className="contracts-layout">
      <section className="contract-register" aria-label="Danh sách hợp đồng" ref={resultsRef}>
        <div className="contract-filters">
          <Tabs label="Trạng thái hợp đồng" value={route.listQuery.status || 'all'}
            onChange={value => setListQuery({ status: value === 'all' ? '' : value })}
            items={[['all', 'Tất cả'], ['ACTIVE', 'Đang hiệu lực'], ['PENDING_CONFIRMATION', 'Chờ xác nhận'], ['TERMINATED', 'Đã kết thúc']]} />
        </div>
        {role === 'tenant' ? <ListSearch label="Tìm mã hợp đồng" primary clearable />
          : <ListControls searchLabel="Tìm mã hợp đồng" />}
        <Table rows={rows} empty="Không tìm thấy hợp đồng" columns={[
          { label: 'Hợp đồng', render: c => <><strong>{c.number}</strong><span className="cell-sub contract-location">{contractLocation(c, room, house)}</span></> },
          { label: 'Người thuê', render: c => c.members.find(m => m.id === String(c.representativeRoomTenantId))?.name || (c.tenantId ? person(c.tenantId).name : '—') },
          { label: 'Thời hạn', render: c => <>{dateLabel(c.start)}<span className="cell-sub">đến {dateLabel(c.end)}</span></> },
          { label: 'Tiền thuê', render: c => money(c.rent) },
          { label: 'Trạng thái', render: c => <Badge status={c.status} /> },
          { actions: true, render: c => <Button variant="small" aria-label={'Chi tiết hợp đồng ' + c.number}
            onClick={() => openDialog('contract-detail', { id: c.id })}>Chi tiết</Button> },
        ]} />
        {role === 'tenant' && <TablePagination resultsRef={resultsRef} resource="hợp đồng" unit="hợp đồng" />}
      </section>
      <ContractRequests contracts={contracts} changes={changes} />
    </div>
  </div>;
}
