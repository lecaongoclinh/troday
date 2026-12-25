import { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { ApiError, request } from '../data/api';
import { dateLabel, day, money, ownHouses } from '../data/selectors';
import { Badge, Button, Empty, Field, Icon, Table } from './ui';
import { markBatchCreated, parseBatchPreview, parseBatchResult, prepareBatchRoom } from '../../../shared/api/invoice-batch.ts';
import { batchDrafts, browserDraftStorage } from '../../../shared/api/invoice-batch-drafts.ts';

import { displayReading, invoiceServiceTotal, serviceInvoiceLine } from '../../../shared/api/invoice-preview.ts';
import { InvoiceManualItems, InvoiceService } from './InvoiceCharges';

function prepareRoom(room, draft) {
  const { contractId, payers, defaultPayerId } = room;
  const { submission, meterLines } = prepareBatchRoom(room, draft.readings[contractId]);
  const fixedLines = room.fixedServices.map(service => serviceInvoiceLine(service, room.occupantCount));
  const payer = payers.find(p => p.id === (draft.payerIds?.[contractId] || defaultPayerId));
  const extras = draft.extras?.[contractId] || [];
  const charges = extras.map(item => ({
    name: item.name.trim(), quantity: String(item.quantity), unitPrice: String(item.price),
  }));
  const validCharges = charges.filter(item => item.name && item.name.length <= 200
    && /^\d{1,9}(\.\d{1,3})?$/.test(item.quantity) && Number(item.quantity) > 0
    && /^\d{1,13}(\.\d{1,2})?$/.test(item.unitPrice));
  const total = invoiceServiceTotal([
    { quantity: '1', unitPrice: room.rentAmount ?? room.baseTotal },
    ...fixedLines, ...meterLines.filter(Boolean), ...validCharges,
  ]);
  const extraError = charges.length !== validCharges.length;
  const payload = submission && payer && !extraError && room.rentAmount != null ? {
    ...submission, payerRoomTenantId: payer.id, expectedTotal: total, extras: charges,
  } : null;
  return { room, meterLines, fixedLines, extras, extraError, payer, total, payload };
}

function BatchRoom({ row, selected, draft, updateDraft, setReading }) {
  const { room, meterLines, fixedLines, extras, extraError, payer, total, payload } = row;
  const { contractId, roomCode } = room;
  const blocked = room.invoiceId || room.blockedReason;
  const [expanded, setExpanded] = useState(true);
  const setExtras = next => updateDraft(prev => ({
    ...prev, extras: { ...prev.extras, [contractId]: typeof next === 'function' ? next(prev.extras?.[contractId] || []) : next },
  }));
  return <section className="batch-room flat-surface">
    <div className="batch-room-heading">
      <div><strong>Phòng {roomCode}</strong><small className="cell-sub">{room.contractNumber}</small></div>
      {room.invoiceStatus === 'DRAFT' ? <Badge tone="green"><Icon name="check" />Đã tạo bản nháp</Badge>
        : room.invoiceStatus ? <Badge status={room.invoiceStatus} />
        : blocked ? <span className="muted">{room.blockedReason || 'Đã có hóa đơn trong kỳ'}</span>
        : <label className="checkbox-row">
          <input type="checkbox" checked={selected} aria-label={`Chọn phòng ${roomCode}`}
            onChange={e => {
              const checked = e.target.checked;
              updateDraft(prev => ({ ...prev, excluded: { ...prev.excluded, [contractId]: !checked } }));
            }} /> Tạo hóa đơn
        </label>}
    </div>
    {blocked && room.invoiceTotal != null && <div className="batch-room-total">
      <span>Tổng hóa đơn</span><strong>{money(room.invoiceTotal)}</strong>
    </div>}
    {!blocked && <fieldset className="invoice-charges form-fieldset" disabled={!selected}>
      <Field label="Người thanh toán">
        <select aria-label={`Người thanh toán · ${roomCode}`} value={payer?.id || ''} onChange={e => {
          const value = e.target.value;
          updateDraft(prev => ({ ...prev, payerIds: { ...prev.payerIds, [contractId]: value } }));
        }}>
          {!payer && <option value="" disabled>Chọn người thanh toán</option>}
          {room.payers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </Field>
      {room.rentAmount == null ? <p className="form-error">Chưa tải được chi tiết tiền phòng. Hãy cập nhật máy chủ và tải lại.</p>
        : <div className="invoice-rent"><strong>Tiền phòng</strong><strong>{money(room.rentAmount)}</strong></div>}
      {room.services.map((service, index) => <InvoiceService key={service.roomServiceId}
        batchRoom={room} service={service} line={meterLines[index]}
        values={draft.readings[contractId]?.[service.roomServiceId] || {}}
        changeReading={(...args) => setReading(contractId, ...args)} />)}
      {!!room.fixedServices.length && <>
        <Button className="batch-fixed-toggle" aria-expanded={expanded} onClick={() => setExpanded(v => !v)}>
          Dịch vụ cố định ({fixedLines.length}) · {money(invoiceServiceTotal(fixedLines))}
          <Icon name="chevron-right" />
        </Button>
        {expanded && room.fixedServices.map((service, index) => <InvoiceService key={service.roomServiceId}
          service={service} line={fixedLines[index]} />)}
      </>}
      <InvoiceManualItems items={extras} setItems={setExtras} />
      {extraError && <p className="form-error">Kiểm tra tên khoản thu, số lượng lớn hơn 0 và đơn giá không âm.</p>}
      <div className="batch-room-total">
        <span>{!selected ? 'Đã bỏ chọn' : payload ? 'Tổng hóa đơn' : 'Chưa đủ thông tin'}</span>
        <strong>{payload && selected ? money(total) : '—'}</strong>
      </div>
    </fieldset>}
  </section>;
}

export default function InvoiceBatch() {
  const { data, me, execute, route } = useApp();
  const houses = ownHouses(data, me);
  const store = batchDrafts(browserDraftStorage, me);
  const [scope, setScope] = useState(() => {
    const previous = store.lastScope();
    const selected = houses.find(house => house.id === route.listQuery.houseId);
    if (selected && selected.id !== previous?.houseId) {
      return { houseId: selected.id, billingPeriod: `${day().slice(0, 7)}-01` };
    }
    return houses.some(house => house.id === previous?.houseId) ? previous
      : { houseId: houses[0]?.id || '', billingPeriod: `${day().slice(0, 7)}-01` };
  });
  const [draft, setDraft] = useState(() => store.read(scope, day(5)));
  const draftRef = useRef(draft);
  const [storageFailed, setStorageFailed] = useState(false);
  const [load, setLoad] = useState(null);
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [review, setReview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [retry, setRetry] = useState(null);
  const submitting = useRef(false);
  const resultRef = useRef(null);
  const { houseId, billingPeriod: period } = scope;
  const { dueDate, readings, excluded } = draft;
  const key = `${houseId}:${period}:${reload}`;

  useEffect(() => {
    batchDrafts(browserDraftStorage, me).remember({ houseId, billingPeriod: period });
  }, [me, houseId, period]);

  useEffect(() => {
    if (!houseId || !period) return;
    const controller = new AbortController();
    request(`/houses/${houseId}/invoice-batch-preview?billingPeriod=${encodeURIComponent(period)}`, { signal: controller.signal })
      .then(value => {
        if (controller.signal.aborted) return;
        const preview = parseBatchPreview(value);
        setLoad(preview?.houseId === houseId && preview.billingPeriod === period
          ? { key, rooms: preview.rooms } : { key, error: 'Máy chủ chưa trả danh sách đúng kỳ thu.' });
      })
      .catch(e => { if (!controller.signal.aborted) setLoad({ key, error: e.message }); });
    return () => controller.abort();
  }, [houseId, period, key]);

  useEffect(() => { if (result) resultRef.current?.scrollIntoView({ block: 'nearest' }); }, [result]);

  if (!houses.length) return <Empty title="Chưa có nhà trọ">Thêm nhà trọ để nhập chỉ số theo phòng.</Empty>;
  const current = load?.key === key ? load : null;
  const rows = (current?.rooms || []).map(room => prepareRoom(room, draft))
    .sort((a, b) => Number(!!(a.room.invoiceId || a.room.blockedReason)) - Number(!!(b.room.invoiceId || b.room.blockedReason)));
  const selected = rows.filter(({ room }) => !room.invoiceId && !room.blockedReason && !excluded[room.contractId]);
  const ready = selected.filter(row => row.payload);
  const incomplete = selected.length - ready.length;
  const grandTotal = invoiceServiceTotal(ready.map(row => ({ quantity: '1', unitPrice: row.total })));
  const locked = saving || !!retry;
  const changeScope = next => {
    draftRef.current = store.read(next, day(5));
    setDraft(draftRef.current);
    setScope(next);
    setStorageFailed(false);
    setResult(null);
    setError('');
  };
  const updateDraft = change => {
    const next = change(draftRef.current);
    draftRef.current = next;
    setDraft(next);
    setStorageFailed(!store.save(scope, next));
  };
  const setReading = (contractId, serviceId, field, value) => updateDraft(previous => ({
    ...previous,
    readings: {
      ...previous.readings,
      [contractId]: { ...previous.readings[contractId], [serviceId]: { ...previous.readings[contractId]?.[serviceId], [field]: value } },
    },
  }));

  const save = async issueImmediately => {
    if (submitting.current || (!retry && (!ready.length || !dueDate))) return;
    const pending = retry || {
      key: crypto.randomUUID(), body: { billingPeriod: period, dueDate, issueImmediately, rooms: ready.map(row => row.payload) },
    };
    submitting.current = true;
    setSaving(true);
    setError('');
    try {
      const value = await execute(() => request(`/houses/${houseId}/invoice-batches`, {
        method: 'POST', body: pending.body, headers: { 'Idempotency-Key': pending.key },
      }), { key: 'invoice-batch:' + houseId, refresh: 'page' });
      const batch = parseBatchResult(value);
      setLoad(previous => previous?.key === key && previous.rooms
        ? { ...previous, rooms: markBatchCreated(previous.rooms, batch.created) } : previous);
      setResult(batch);
      setReview(false);
      setRetry(null);
    } catch (e) {
      setReview(false);
      setError(e.message);
      const uncertain = !(e instanceof ApiError) || !e.status || e.status >= 500
        || (e.status === 409 && e.message.includes('đang xử lý hoặc cần đối soát'));
      setRetry(uncertain ? pending : null);
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  };

  return <div className="batch-panel">
    <div className="batch-layout">
      <div className="batch-scroll" hidden={review}>
        {result && <section ref={resultRef} aria-live="polite" className="stack">
          <h3 className="small-title">Hóa đơn vừa tạo ({result.created.length})</h3>
          {result.created.length === 0 && <p className="muted">Đợt nhập này chưa tạo được hóa đơn.</p>}
          {result.created.map(({ roomCode, invoice }) => <details className="flat-surface padded" key={invoice.id}>
            <summary>Phòng {roomCode} · HĐ-{invoice.id} · {money(invoice.total)} · <Badge status={invoice.status} /></summary>
            <Table rows={invoice.items || []} columns={[
              { label: 'Khoản thu', render: item => <>{item.name}{item.calculationMethod === 'METERED'
                && <small className="cell-sub">{displayReading(item.previousReading)} → {displayReading(item.currentReading)} {item.unit}</small>}</> },
              { label: 'Số lượng', key: 'quantity' },
              { label: 'Thành tiền', render: item => money(item.amount) },
            ]} />
          </details>)}
          {result.skipped.map(row => <p className="form-error" key={row.contractId}>
            Phòng {rows.find(({ room }) => room.contractId === row.contractId)?.room.roomCode || row.contractId} · {row.reason}
          </p>)}
        </section>}
        <fieldset className="form-fieldset" disabled={locked}>
          <div className="form-grid invoice-batch-controls">
            <Field label="Nhà trọ"><select value={houseId} onChange={e => changeScope({ ...scope, houseId: e.target.value })}>
              {houses.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
            </select></Field>
            <Field label="Kỳ thu"><input type="month" value={period.slice(0, 7)} required
              onChange={e => changeScope({ ...scope, billingPeriod: e.target.value ? `${e.target.value}-01` : '' })} /></Field>
            <Field label="Hạn thanh toán"><input type="date" value={dueDate} required disabled={!period}
              onChange={e => { const value = e.target.value; updateDraft(previous => ({ ...previous, dueDate: value })); }} /></Field>
          </div>
          <p className={storageFailed ? 'form-error' : 'muted'} role={storageFailed ? 'alert' : undefined}>
            {storageFailed ? 'Chưa lưu được chỉ số trên trình duyệt này. Các ô đang nhập có thể bị mất khi đóng hộp thoại.'
              : 'Chỉ số tự lưu trên trình duyệt này theo nhà trọ và kỳ thu.'}
          </p>
          {period && !current && <p role="status">Đang tải các phòng cần nhập chỉ số…</p>}
          {current?.error && <p className="form-error" role="alert">{current.error}</p>}
          {current && <div className="invoice-batch-list-header">
            <h3 className="small-title">Danh sách phòng</h3>
            <Button onClick={() => setReload(v => v + 1)}>Tải lại danh sách</Button>
          </div>}
          {current?.rooms?.length === 0 && <Empty title="Chưa có phòng cần nhập chỉ số" />}
          <div className="invoice-batch-rooms">{rows.map(row => <BatchRoom
            key={row.room.contractId} row={row} selected={!excluded[row.room.contractId]}
            draft={draft} updateDraft={updateDraft} setReading={setReading} />)}</div>
        </fieldset>
      </div>
      {review && <div className="batch-scroll batch-confirm">
        <h3>Xác nhận tạo và phát hành</h3>
        <p>{houses.find(h => h.id === houseId)?.name} · Kỳ {period.slice(0, 7).split('-').reverse().join('/')} · Hạn thanh toán {dateLabel(dueDate)}</p>
        <p>Sau khi phát hành, người thuê sẽ thấy hóa đơn. Bạn cần hủy hóa đơn nếu muốn thay đổi các khoản thu.</p>
        {ready.map(({ room, payer, total }) => <div className="batch-room-total" key={room.contractId}>
          <span>Phòng {room.roomCode} · {payer.name}<small className="cell-sub">{room.contractNumber}</small></span>
          <strong>{money(total)}</strong>
        </div>)}
      </div>}
      <div className="batch-footer">
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="batch-actions">
          <div className="batch-summary">
            <span>{ready.length} phòng sẵn sàng{incomplete > 0 && ` · ${incomplete} phòng chưa đủ thông tin, bỏ qua`}</span>
            <strong>{money(grandTotal)}</strong>
          </div>
          {retry ? <Button variant="primary" onClick={() => save(retry.body.issueImmediately)} disabled={saving}>
            {saving ? 'Đang xử lý…' : retry.body.issueImmediately ? 'Thử lại tạo và phát hành' : 'Thử lại tạo bản nháp'}
          </Button> : review ? <>
            <Button disabled={saving} onClick={() => setReview(false)}>Quay lại</Button>
            <Button variant="primary" disabled={saving} onClick={() => save(true)}>
              {saving ? 'Đang phát hành…' : `Xác nhận phát hành (${ready.length})`}
            </Button>
          </> : <>
            <Button onClick={() => save(false)} disabled={saving || !ready.length || !dueDate}>
              {saving ? 'Đang tạo…' : `Tạo bản nháp hóa đơn (${ready.length})`}
            </Button>
            <Button variant="primary" disabled={saving || !ready.length || !dueDate}
              onClick={() => { setError(''); setReview(true); }}>Tạo và phát hành</Button>
          </>}
        </div>
      </div>
    </div>
  </div>;
}
