import { useEffect, useState } from 'react';
import {
  candidateSearchLabel, candidateSearchPlaceholder, deliveryLabels, emailInvitationTitle, lookupCandidates,
} from '../../../shared/api/occupant-invitations.ts';
import { useApp } from '../context/AppContext';
import { list, request, send } from '../data/api';
import { dateLabel, day } from '../data/selectors';
import { Button, Field } from './ui';
import './joinInvitation.css';

function PendingEmails({ contractId, onChange }) {
  const [rows, setRows] = useState([]), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);
  const refresh = () => setVersion(v => v + 1);
  useEffect(() => {
    const controller = new AbortController();
    let timer;
    request(`/contracts/${contractId}/occupant-email-invitations`, { signal: controller.signal })
      .then(data => {
        if (controller.signal.aborted) return;
        const current = list(data);
        setRows(current);
        if (current.some(i => ['QUEUED', 'SENDING'].includes(i.deliveryStatus))) timer = setTimeout(refresh, 4000);
      }).catch(e => { if (!controller.signal.aborted) setError(e.message); });
    return () => { clearTimeout(timer); controller.abort(); };
  }, [contractId, version]);
  async function manage(item, action) {
    setBusy(true); setError('');
    try {
      await send(`/occupant-email-invitations/${item.id}/${action}`);
      onChange();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); refresh(); }
  }
  if (!error && !rows.length) return null;
  return <div className="join-pending">
    <strong>Thư mời đăng ký</strong>
    {rows.map(i => <div className="join-recipient" key={i.id}>
      <span>{i.email}<small>{deliveryLabels[i.deliveryStatus]} · Vào ở {dateLabel(i.plannedMoveInDate)}</small></span>
      <Button variant="small" disabled={busy || ['QUEUED', 'SENDING'].includes(i.deliveryStatus)} onClick={() => manage(i, 'resend')}>Gửi lại</Button>
      <Button variant="small" disabled={busy} onClick={() => manage(i, 'cancel')}>Rút thư</Button>
    </div>)}
    {error && <div role="alert" className="form-error">{error} <Button variant="small" onClick={() => { setError(''); refresh(); }}>Tải lại</Button></div>}
  </div>;
}

export default function JoinInvitation({ contract, Editor }) {
  const { room, saveResult, execute } = useApp();
  const [query, setQuery] = useState(''), [selected, select] = useState(null);
  const [result, setResult] = useState(null), [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const cid = contract.id, contact = query.trim();
  const firstDay = contract.start > day() ? contract.start : day();
  function resetSearch() {
    setError(''); select(null); setResult(null); setVersion(v => v + 1);
  }
  useEffect(() => lookupCandidates(contact, signal => request(`/contracts/${cid}/join-candidates/search`,
    { method: 'POST', body: { query: contact }, signal }), setResult, setError), [cid, contact, version]);
  const email = result?.canInviteByEmail;
  const recipient = result?.items.find(item => item.id === selected);
  async function submit(values) {
    const info = { plannedMoveInDate: values.plannedMoveInDate, message: values.message, representativeConsent: true };
    try {
      if (email) return await execute(() => send(`/contracts/${cid}/occupant-email-invitations`, { ...info, email: contact }));
      if (!recipient) throw new Error('Hãy chọn người được mời.');
      return await saveResult('joinRequests', () => send('/occupant-join-requests', {
        ...info, contractId: cid, applicantId: recipient.id,
      }));
    } catch (e) {
      if (e.status === 409) resetSearch();
      throw e;
    }
  }
  return <Editor title="Mời thêm người ở ghép" initial={{ plannedMoveInDate: firstDay }}
    submitDisabled={!email && !recipient} submitLabel={email ? emailInvitationTitle : 'Đồng ý và gửi lời mời'}
    successMessage={email ? 'Đã xếp hàng gửi thư. Mở lại mục mời ở ghép để xem trạng thái.' : 'Đã gửi lời mời vào ở.'}
    onSubmit={submit}
    beforeFields={<div className="join-picker">
      <p>Phòng {contract.roomCode || room(contract.roomId)?.code || `#${contract.roomId}`} · Hợp đồng {contract.number}. Người được mời đồng ý trước khi chủ trọ duyệt.</p>
      <Field label={candidateSearchLabel} full>
        <input name="applicantContact" autoComplete="off" maxLength={150} value={query} placeholder={candidateSearchPlaceholder}
          onChange={e => { setQuery(e.target.value); resetSearch(); }} />
      </Field>
      <div aria-live="polite" className={email ? 'join-email' : 'muted'}>
        {error ? <span role="alert">{error} <Button variant="small" onClick={resetSearch}>Thử lại</Button></span>
          : result?.hint || 'Đang tìm…'}
      </div>
      {result?.items.map(person => <button type="button" className="join-recipient" key={person.id}
        aria-pressed={selected === person.id} onClick={() => select(person.id)}>
        <span>{person.fullName}<small>{person.maskedContact}</small></span>
        <b>{selected === person.id ? '✓ Đã chọn' : 'Chọn'}</b>
      </button>)}
    </div>}
    fields={[
      { name: 'plannedMoveInDate', label: 'Ngày dự kiến vào ở', type: 'date', min: firstDay, max: contract.end, required: true },
      { name: 'message', label: 'Lời nhắn', type: 'textarea', maxLength: 2000, full: true },
    ]}>
    <PendingEmails contractId={cid} onChange={resetSearch} />
  </Editor>;
}
