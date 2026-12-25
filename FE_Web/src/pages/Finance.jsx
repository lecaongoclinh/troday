import { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import HousePicker from '../components/HousePicker';
import ListControls, { PagedTable } from '../components/ListControls';
import { isOnListPage } from '../data/api';
import { money, dateLabel, ownHouses, totalInvoice } from '../data/selectors';
import { Badge, Button, PageHeader, Table, Tabs } from '../components/ui';
import '../styles/invoices.css';

const allHouses = { id: '', name: 'Tất cả nhà trọ', address: '' };
const statusTabs = [
  ['all', 'Tất cả'], ['UNPAID', 'Trong hạn'], ['OVERDUE', 'Quá hạn'],
  ['PAID', 'Đã thanh toán'], ['DRAFT', 'Bản nháp'], ['CANCELLED', 'Đã hủy'],
];

function InvoiceStats({ summary }) {
  const cards = [
    ['Chưa thanh toán', summary && money(summary.outstandingTotal),
      summary && `${summary.outstandingCount} hóa đơn · ${summary.overdueCount} quá hạn`],
    ['Đã thanh toán', summary && money(summary.paidTotal), summary && `${summary.paidCount} hóa đơn`],
    ['Tổng hóa đơn', summary?.invoiceCount, 'Tất cả trạng thái'],
  ];
  return <div className="kpi-grid invoice-kpis">
    {cards.map(([label, value, foot]) => <div className="kpi" key={label}>
      <span className="kpi-label">{label}</span>
      <div className="kpi-value">{value ?? '—'}</div>
      <div className="kpi-foot">{foot}</div>
    </div>)}
  </div>;
}

export function Invoices() {
  const { data, route, role, me, openDialog, setListQuery } = useApp();
  const landlord = role === 'landlord';
  const { status, houseId } = route.listQuery;
  const houses = [allHouses, ...ownHouses(data, me)];
  const selected = houses.find(h => h.id === houseId) || allHouses;
  const visible = data.invoices.filter(invoice => isOnListPage(data, invoice.id));
  const linkedInvoiceId = data.invoices.find(invoice => invoice.id === route.id)?.id;
  useEffect(() => { if (linkedInvoiceId) openDialog('invoice-detail', { id: linkedInvoiceId }); }, [linkedInvoiceId, openDialog]);

  const tabs = <Tabs label="Trạng thái hóa đơn" value={status || 'all'}
    items={landlord ? statusTabs : statusTabs.filter(([key]) => key !== 'DRAFT')}
    onChange={value => setListQuery({ status: value === 'all' ? '' : value })} />;
  const searchLabel = 'Tìm mã hóa đơn, hợp đồng hoặc phòng';
  return <div className="invoice-page">
    <PageHeader title="Hóa đơn" description={landlord ? 'Theo dõi thu chi, rõ ràng từng khoản thanh toán.' : 'Mọi khoản chi cho ngôi nhà của bạn, rõ ràng trong một nơi.'}>
      {landlord && <>
        <Button onClick={() => openDialog('invoice-batch')}>Nhập chỉ số theo nhà</Button>
        <Button variant="primary" icon="plus" onClick={() => openDialog('invoice')}>Tạo hóa đơn</Button>
      </>}
    </PageHeader>
    <InvoiceStats summary={data.pagination?.summary} />
    {landlord ? <>
      <div className="invoice-toolbar">
        <div className="invoice-filters">
          <HousePicker prefix="invoice" houses={houses} house={selected}
            select={id => { if (id !== selected.id) setListQuery({ houseId: id }); }} />
          {tabs}
        </div>
        <ListControls searchLabel={searchLabel} />
      </div>
      <InvoiceTable rows={visible} />
    </> : <PagedTable filters={tabs} resource="hóa đơn" unit="hóa đơn" searchLabel={searchLabel}>
      <InvoiceTable rows={visible} />
    </PagedTable>}
  </div>;
}

function InvoiceTable({ rows }) {
  const { role, room, house, contract, openDialog } = useApp();
  const landlord = role === 'landlord';
  return <Table rows={rows} empty="Không có hóa đơn phù hợp" columns={[
      { label: 'Hóa đơn', render: i => {
        const r = room(i.roomId);
        const name = house(r?.houseId || contract(i.contractId)?.houseId)?.name;
        return <><strong>{i.code}</strong><span className="cell-sub">{name && name + ' · '}Phòng {r?.code || `#${i.roomId}`}</span></>;
      } },
      { label: 'Người trả', key: 'payerName' },
      { label: 'Kỳ thu', render: i => i.period?.slice(0, 7).split('-').reverse().join('/') || '—' },
      { label: 'Hạn thanh toán', render: i => dateLabel(i.due) },
      { label: 'Tổng cộng', render: i => <strong className="teal">{money(totalInvoice(i))}</strong> },
      { label: 'Trạng thái', render: i => <Badge status={i.status} /> },
      { actions: true, render: i => <div className="table-actions">
        <Button variant="small" onClick={() => openDialog('invoice-detail', { id: i.id })}>Chi tiết</Button>
        {landlord && i.status === 'DRAFT' && <>
          <Button variant="small" onClick={() => openDialog('invoice', { id: i.id })}>Sửa</Button>
          <Button variant="small primary" onClick={() => openDialog('decision', {
            collection: 'invoices', id: i.id, status: 'UNPAID', title: `Phát hành hóa đơn ${i.code}`,
          })}>Phát hành</Button>
        </>}
        {landlord && ['UNPAID', 'OVERDUE'].includes(i.status) && <Button variant="small primary"
          onClick={() => openDialog('decision', { collection: 'invoices', id: i.id, status: 'PAID', title: 'Xác nhận đã thu tiền' })}>Xác nhận thu</Button>}
      </div> },
    ]} />;
}
