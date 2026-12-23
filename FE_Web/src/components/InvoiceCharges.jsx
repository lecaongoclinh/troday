import { useEffect, useRef } from 'react';
import { invoiceServiceTotal } from '../../../shared/api/invoice-preview.ts';
import { money } from '../data/selectors';
import { Button, Field } from './ui';

const readingInput = {
  type: 'number', inputMode: 'numeric', 'data-input-kind': 'meter',
  min: 0, max: 999999999, step: 1, required: true,
};

export function InvoiceService({ service, values = {}, line, changeReading, batchRoom }) {
  const { roomServiceId, name, previousReading, previousBillingPeriod } = service;
  const metered = service.calculationMethod === 'METERED';
  const start = previousReading ?? values.previousReading ?? '';
  const end = values.currentReading ?? '';
  const prefix = batchRoom ? `batch-${batchRoom.contractId}-${roomServiceId}` : undefined;
  const label = batchRoom ? `${name} · ${batchRoom.roomCode}` : name;
  const errorId = `reading-error-${prefix || roomServiceId}`;
  const alertRef = useRef(null);
  const error = metered && end !== '' && !line && (start === ''
    ? 'Nhập chỉ số đầu để tính lượng sử dụng.'
    : Number(end) < Number(start)
      ? `Chỉ số cuối phải từ ${start} trở lên.`
      : 'Chỉ số phải là số nguyên không âm, tối đa 9 chữ số.');
  useEffect(() => {
    if (error) alertRef.current?.scrollIntoView({ block: 'nearest' });
  }, [error]);
  return <div className="invoice-service">
    <div className="invoice-service-line">
      <div>
        <strong>{name}</strong>
        <small>{money(service.unitPrice)} / {service.unit}{line && ` · Số lượng ${line.quantity}`}</small>
      </div>
      {line ? <strong>{money(invoiceServiceTotal([line]))}</strong> : <span>Chờ chỉ số</span>}
    </div>
    {metered && <>
      <div className="form-grid invoice-readings">
        <Field label="Chỉ số đầu">
          {previousReading === null ? <input name={prefix && `${prefix}-previous`} aria-label={`Chỉ số đầu · ${label}`} {...readingInput} value={start}
            onChange={e => changeReading(roomServiceId, 'previousReading', e.target.value)} />
            : <input name={prefix && `${prefix}-previous`} aria-label={`Chỉ số đầu · ${label}`} readOnly value={start} />}
        </Field>
        <Field label="Chỉ số cuối">
          <input name={prefix && `${prefix}-current`} aria-label={`Chỉ số cuối · ${label}`} {...readingInput} value={end}
            aria-invalid={!!error} aria-describedby={error ? errorId : undefined}
            onChange={e => changeReading(roomServiceId, 'currentReading', e.target.value)} />
        </Field>
      </div>
      {previousBillingPeriod && <small className="invoice-meter-note">
        Chỉ số đầu lấy từ kỳ {previousBillingPeriod.slice(0, 7).split('-').reverse().join('/')}
      </small>}
      {error && <p ref={alertRef} id={errorId} className="form-error" role="alert">{error}</p>}
    </>}
  </div>;
}

export function InvoiceManualItems({ items, setItems }) {
  const changeItem = (index, field, value) => setItems(rows => rows.map((row, i) => {
    if (i !== index) return row;
    const changed = { ...row, [field]: value };
    if (field === 'previousReading' || field === 'currentReading') {
      const previous = changed.previousReading;
      const current = changed.currentReading;
      if (previous !== '' && current !== '' && previous != null && current != null) {
        changed.quantity = Number(current) - Number(previous);
      }
    }
    return changed;
  }));
  return <>
    <div className="invoice-editor-items">{items.map((item, index) => {
      const service = item.type === 'SERVICE';
      const signed = service || item.type === 'RENT';
      return <div className="invoice-editor-row" key={index}>
        <Field label="Khoản thu"><input disabled={signed} required maxLength={200} value={item.name} onChange={e => changeItem(index, 'name', e.target.value)} /></Field>
        <Field label="Số lượng"><input disabled={signed} required type="number" min="0.001" step="0.001" value={item.quantity}
          onChange={e => changeItem(index, 'quantity', e.target.value)} /></Field>
        <Field label="Đơn giá (đ)"><input disabled={signed} required type="number" min="0" step="0.01" value={item.price}
          onChange={e => changeItem(index, 'price', e.target.value)} /></Field>
        {service && item.calculationMethod === 'METERED' && <>
          <Field label="Chỉ số đầu"><input {...readingInput} value={item.previousReading ?? ''}
            readOnly={item.inheritedReading != null} title={item.inheritedReading != null ? 'Lấy từ kỳ trước' : undefined}
            onChange={e => changeItem(index, 'previousReading', e.target.value)} /></Field>
          <Field label="Chỉ số cuối"><input {...readingInput} min={item.previousReading || 0} value={item.currentReading ?? ''}
            onChange={e => changeItem(index, 'currentReading', e.target.value)} /></Field>
        </>}
        <Button icon="x" disabled={signed} aria-label={`Xóa khoản ${index + 1}`} onClick={() => setItems(items.filter((_, i) => i !== index))} />
      </div>;
    })}</div>
    <Button onClick={() => setItems([...items, { type: 'OTHER', name: '', quantity: 1, unit: 'lần', price: 0 }])}>Thêm khoản thu</Button>
  </>;
}
