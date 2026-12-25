import { ContractTerms } from './PostContent';
import { useApp } from '../context/AppContext';
import { landlordName } from '../data/api';
import { contractLocation, dateLabel, money, visibleContracts } from '../data/selectors';
import { Badge, Button, Empty, Icon } from './ui';

export function ServiceTerms({ terms }) {
  if (!Array.isArray(terms)) return <p className="muted">Chưa có bảng giá dịch vụ. Cần đối chiếu hợp đồng trước khi lập hóa đơn.</p>;
  if (!terms.length) return <p className="muted">Hợp đồng không thu phí dịch vụ.</p>;
  const methods = { METERED: 'Theo chỉ số', PER_PERSON: 'Theo người', PER_ROOM: 'Theo phòng' };
  return <div className="invoice-detail">
    {terms.map(term => <div key={term.roomServiceId}>
      <span>{term.name} · {methods[term.calculationMethod]}</span>
      <strong>{money(term.unitPrice)} / {term.unit}</strong>
    </div>)}
  </div>;
}

export default function ContractDetails({ id, revisions }) {
  const { data, role, me, room, house, person, openDialog, closeDialog } = useApp();
  const row = visibleContracts(data, me, role).find(contract => contract.id === id);
  if (!row) return <Empty title="Không tìm thấy hợp đồng">Hợp đồng không còn khả dụng trong tài khoản của bạn.</Empty>;
  const current = revisions.find(r => r.id === String(row.currentRevisionId));
  const draft = revisions.find(r => r.status === 'DRAFT');
  const contract = { ...row, revisions: revisions.map(r => ({ ...r, version: r.revisionNumber })),
    terms: current?.content || '', revisionNo: current?.revisionNumber,
    feedback: revisions.find(r => r.tenantFeedback)?.tenantFeedback };

  const effectiveDates = new Map(data.changeRequests.filter(change => change.contractId === contract.id && change.proposal?.priceFrom)
    .map(change => [String(change.proposedRevisionId), change.proposal.priceFrom]));
  return (
    <>
      <div className="contract-detail-version"><Badge tone="gray">Phiên bản {contract.revisionNo || 1}</Badge></div>
      <div className="contract-layout" id="contract-details">
        <div className="flat-surface padded">
          <div className="contract-paper-head">
            <Icon name="file-text" />
            <span>Hợp đồng thuê phòng trọ</span>
            <strong>{contract.number}</strong>
            <Badge status={contract.status} />
          </div>
          <div className="invoice-detail">
            <div><span>Bên cho thuê</span><strong>{landlordName(contract) || person(contract.ownerId).fullName?.trim() || 'Chưa có tên chủ trọ'}</strong></div>
            <div><span>Đại diện bên thuê</span><strong>{contract.tenantId ? person(contract.tenantId).name : 'Chưa có thông tin đại diện'}</strong></div>
            <div><span>Phòng thuê</span><strong>{contractLocation(contract, room, house)}</strong></div>
            <div><span>Thời hạn</span><strong>{dateLabel(contract.start)} — {dateLabel(contract.end)}</strong></div>
            <div><span>Tiền phòng / tháng</span><strong>{money(contract.rent)}</strong></div>
            <div><span>Tiền đặt cọc</span><strong>{money(contract.deposit)}</strong></div>
          </div>
          {contract.priceRevisionId && String(contract.priceRevisionId) !== String(contract.currentRevisionId) &&
            <p className="muted">Giá đang áp dụng theo phiên bản {contract.revisions.find(r => r.id === String(contract.priceRevisionId))?.version}. Bảng giá gia hạn có trong lịch sử phiên bản.</p>}
          <h3 className="small-title">Giá dịch vụ theo hợp đồng</h3>
          {contract.status === 'PENDING_CONFIRMATION' && !Array.isArray(contract.serviceTerms)
            ? <p className="muted">Bản này còn thiếu giá dịch vụ. Đại diện người thuê cần gửi góp ý chỉnh sửa để chủ trọ gửi lại bảng giá.</p>
            : <ServiceTerms terms={contract.serviceTerms} />}
          <h3 className="small-title">Điều khoản thỏa thuận</h3>
          <ContractTerms content={contract.terms} />
          {contract.feedback && <div className="flow-banner">Góp ý từ người thuê: {contract.feedback}</div>}
          <h3 className="small-title">Người trong hợp đồng</h3>
          {contract.members.map(member => (
            <div className="list-row" key={member.id}>
              <div><strong>{member.name}</strong><small>{member.identity || 'Chưa cập nhật giấy tờ'}</small></div>
              <Badge status={member.status} />{role === 'landlord' && member.status === 'PLANNED' && member.id !== String(contract.representativeRoomTenantId) && <Button onClick={() => openDialog('cancel-member', { id: member.id, contractId: contract.id })}>Hủy thành viên dự kiến</Button>}
            </div>
          ))}
        </div>

        <aside className="stack">
          <div className="subtle-panel">
            <h3>Thao tác hợp đồng</h3>
            <div className="stack">
              {role === 'tenant' && contract.members.some(m => m.tenantId === me && ['ACTIVE', 'LEFT'].includes(m.status)) && <Button onClick={() => openDialog('review', { roomId: contract.roomId, contractId: contract.id, memberId: contract.members.find(m => m.tenantId === me && ['ACTIVE', 'LEFT'].includes(m.status)).id })}>Đánh giá phòng đã thuê</Button>}
              {contract.status === 'PENDING_CONFIRMATION' && role === 'tenant' && contract.tenantId === me && (
                <>
                  <Button variant="primary" icon="check" disabled={contract.serviceTerms === null} onClick={() => openDialog('decision', { collection: 'contracts', id: contract.id, status: 'CONFIRMED', title: 'Xác nhận hợp đồng' })}>Xác nhận hợp đồng</Button>
                  <Button onClick={() => openDialog('contract-feedback', { id: contract.id })}>Gửi góp ý chỉnh sửa</Button>
                </>
              )}
              {['CONFIRMED', 'ACTIVE'].includes(contract.status) && role === 'landlord' && contract.members.some(member => member.status === 'PLANNED') && (
                <Button variant="primary" onClick={() => openDialog('move-in', { id: contract.id })}>Xác nhận vào ở</Button>
              )}
              {contract.status === 'DRAFT' && role === 'landlord' && draft && (
                <Button onClick={() => openDialog('contract', { id: contract.id, draft })}>Chỉnh sửa và gửi lại</Button>
              )}
              {contract.status === 'ACTIVE' && role === 'tenant' && contract.tenantId === me && (
                <>
                  <Button onClick={() => openDialog('join', { id: contract.id })}>Mời người ở ghép vào phòng</Button>
                  {!data.changeRequests.some(change => change.contractId === contract.id && ['PENDING', 'APPROVED_WAITING_CONFIRMATION', 'READY_TO_APPLY'].includes(change.status)) && <Button onClick={() => openDialog('contract-change', { id: contract.id })}>Đề nghị điều chỉnh</Button>}
                </>
              )}
              {['PENDING_CONFIRMATION', 'CONFIRMED'].includes(contract.status) && role === 'landlord' && (
                <Button variant="danger" onClick={() => openDialog('decision', { collection: 'contracts', id: contract.id, status: 'CANCELLED', title: 'Hủy hợp đồng', reason: true })}>Hủy hợp đồng</Button>
              )}
              {['TERMINATED', 'CANCELLED'].includes(contract.status) && <p className="muted tiny">Hợp đồng được lưu để bạn xem lại lịch sử.</p>}
            </div>
          </div>
          <div className="flat-surface padded">
            <h3 className="small-title">Lịch sử phiên bản</h3>
            {(contract.revisions || []).map(revision => (
              <details key={revision.id} className="contract-version">
                <summary>Phiên bản {revision.version}{revision.id === String(contract.currentRevisionId) && ' · Hiện hành'}</summary>
                <Badge status={revision.status} />
                <p>{dateLabel(effectiveDates.get(revision.id) || revision.effectiveFrom || revision.startDate)} – {dateLabel(revision.endDate)}</p>
                <ServiceTerms terms={revision.serviceTerms} />
                {revision.rentAmount != null && <p>Tiền thuê {money(revision.rentAmount)} · Tiền cọc {money(revision.depositAmount)}</p>}
                {revision.templateName && <p>Mẫu {revision.templateName} · Phiên bản mẫu {revision.templateVersion}</p>}
                <ContractTerms content={revision.content} />
              </details>
            ))}
          </div>
        </aside>
      </div>
      <div className="form-actions"><Button onClick={closeDialog}>Đóng</Button></div>
    </>
  );
}
