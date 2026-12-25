import { InvoiceManualItems, InvoiceService } from './InvoiceCharges';
import { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { NAV } from '../data/navigation';
import { request, send, id, list, allPages, uploadFile, openFile } from '../data/api';
import { dateLabel, day, money, ownHouses, ownRooms, publicPosts, totalInvoice } from '../data/selectors';
import { Badge, Button, Empty, Field, Icon, Table } from './ui';
import ContractDetails, { ServiceTerms } from './ContractDetails';
import InvoiceBatch from './InvoiceBatch';
import RoommateProfileForm from './RoommateProfileForm';
import Notifications from './Notifications';
import AreaPicker from './AreaPicker';
import ListingRoomPicker from './ListingRoomPicker';
import { SearchChoice } from './SearchChoice';
import { ContractTerms, PostEditor } from './PostContent';
import { postText } from '../../../shared/api/post-content.ts';
import { listingHouses, listingSelection, suggestedListingTitle } from '../../../shared/api/listing-rooms.ts';
import { displayReading, validReading, invoiceServiceTotal, parseInvoicePreview, roomRentLine, serviceInvoiceLine } from '../../../shared/api/invoice-preview.ts';
import { displayFieldValue } from '../../../shared/api/labels.ts';
import { paperTerms } from '../../../shared/api/paper-terms.ts';
import { roomSearchDraft, roomSearchFields, roomSearchProfileBody, roomSearchProfilePath } from '../../../shared/api/room-search-profile.ts';

export default function Dialogs() {
  const { dialog, closeDialog } = useApp(), ref = useRef();
  useEffect(() => { if (dialog && ref.current && !ref.current.open) ref.current.showModal(); }, [dialog]);
  if (!dialog) return null;
  const dialogClass = { contract: 'contract-form-dialog', template: 'template-dialog', notifications: 'notifications-dialog', 'contract-detail': 'contract-detail-dialog', 'invoice-batch': 'invoice-batch-dialog', invoice: dialog.id ? '' : 'new-invoice-dialog' }[dialog.type] || '';
  return <dialog className={`app-dialog ${dialogClass}`} aria-labelledby="app-dialog-title" ref={ref} onCancel={closeDialog} onClick={e => { if (e.target === ref.current) { const r = ref.current.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeDialog(); } }}><DialogContent key={`${dialog.type}:${dialog.id || dialog.roomId || ''}`} /></dialog>;
}
function Frame({ title, children }) { const { closeDialog } = useApp(); return <><div className="dialog-header"><h2 id="app-dialog-title">{title}</h2><button className="icon-button" type="button" aria-label="Đóng hộp thoại" onClick={closeDialog}><Icon name="x" /></button></div><div className="dialog-content">{children}</div></>; }
const text = (name, label, extra = {}) => ({ name, label, required: true, ...extra });
const number = (name, label, extra = {}) => text(name, label, { type: 'number', min: 0, step: '0.01', max: '9999999999999.99', ...extra });
const select = (name, label, options, extra = {}) => text(name, label, { type: 'select', options, ...extra });
const options = (rows, label) => rows.map(r => [r.id, label(r)]);
function Editor({ title, fields = [], initial = {}, onSubmit, beforeFields, children, layout, actionSummary, submitLabel = 'Lưu thay đổi', submitDisabled = false }) {
  const { closeDialog, notify } = useApp();
  const [error, setError] = useState(''), [busy, setBusy] = useState(false), submitting = useRef(false);
  const submit = async e => {
    e.preventDefault(); if (submitting.current || submitDisabled) return;
    const form = e.currentTarget, values = Object.fromEntries(new FormData(form));
    for (const f of fields) {
      if (f.type === 'number') values[f.name] = Number(values[f.name]);
      if (f.type === 'contract-content' && !postText(values[f.name] || '').trim()) {
        setError('Vui lòng nhập nội dung điều khoản.');
        return;
      }
    }
    submitting.current = true; setBusy(true); setError('');
    try { await onSubmit(values, form); closeDialog(); notify('Đã lưu thay đổi.'); }
    catch (e) { setError(e.message || 'Vui lòng kiểm tra thông tin và thử lại.'); }
    finally { submitting.current = false; setBusy(false); }
  };
  const inputs = fields.map(f => f.type === 'area'
    ? <AreaPicker key={f.name} label={f.label} initial={initial} required={f.required} mode={f.mode} />
    : f.type === 'contract-content' ? <PostEditor contract key={f.editorKey ?? f.name} name={f.name} label={f.label}
      initial={f.value ?? initial?.[f.name]} onChange={f.onChange} disabled={busy} clearError={setError} />
    : f.type === 'post-content' ? <PostEditor key={f.name} label={f.label} initial={initial?.[f.name]} disabled={busy} clearError={setError} />
    : <Field key={f.name} label={f.label} full={f.full}>{f.type === 'select' ? <select name={f.name} required={f.required} defaultValue={initial?.[f.name] ?? f.options[0]?.[0]}>{f.options.map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select> : f.type === 'textarea' ? <textarea name={f.name} {...(f.onChange ? { value: f.value, onChange: f.onChange } : { defaultValue: initial?.[f.name] || '' })} required={f.required} placeholder={f.placeholder} maxLength={f.maxLength || 10000} /> : <input type={f.type || 'text'} name={f.name} {...(f.onChange ? { value: f.value, onChange: f.onChange } : { defaultValue: initial?.[f.name] ?? f.defaultValue ?? '' })} required={f.required} disabled={f.disabled} placeholder={f.placeholder} inputMode={f.inputMode} min={f.min} max={f.max} step={f.type === 'number' ? f.step || 'any' : undefined} maxLength={f.maxLength || 500} />}</Field>);
  const content = layout
    ? layout(Object.fromEntries(fields.map((field, index) => [field.name, inputs[index]])))
    : <>{beforeFields}<div className="form-grid">{inputs}</div>{children}</>;
  return <Frame title={title}><form onSubmit={submit}><fieldset disabled={busy} className="form-fieldset">
    {content}
    {error && <p className="form-error" role="alert">{error}</p>}<div className="form-actions">{actionSummary}<Button onClick={closeDialog}>Hủy</Button><Button type="submit" variant="primary" disabled={busy || submitDisabled}>{busy ? 'Đang lưu…' : submitLabel}</Button></div></fieldset></form></Frame>;
}
function Unavailable({ title, children }) { return <Frame title={title}><Empty title="Chưa thể hoàn tất thao tác">{children}</Empty></Frame>; }

function ListingEditor({ post, initialRoomId, houses, rooms, save }) {
  const [houseId, setHouseId] = useState('');
  const [roomId, setRoomId] = useState(initialRoomId);
  const [customTitle, setCustomTitle] = useState(post?.title);
  const choices = listingHouses(houses);
  const { house, room } = listingSelection(choices, houseId, roomId);
  const initial = post || rooms.find(item => item.id === room?.id);

  async function submit(values, form) {
    const selectedId = post?.roomId || room?.id;
    if (!selectedId) throw new Error('Vui lòng chọn nhà trọ và phòng từ danh sách.');
    if (!values.description.trim()) throw new Error('Vui lòng nhập nội dung tin đăng.');
    if (new TextEncoder().encode(values.description).length > 65535) throw new Error('Nội dung tin đăng quá dài. Hãy rút gọn nội dung hoặc xóa bớt định dạng.');
    const files = [...form.elements.postImages.files];
    const newIds = await Promise.all(files.map(file => uploadFile(file, 'POST_IMAGE')));
    return save('posts', post, {
      ...values,
      roomId: selectedId,
      ...(newIds.length ? { imageFileIds: [...(post?.imageFileIds || []), ...newIds] } : {}),
      amenities: values.amenities.split(',').map(item => item.trim()).filter(Boolean),
    });
  }

  return <Editor title={post ? 'Chỉnh sửa tin đăng' : 'Tạo tin đăng'} initial={initial}
    beforeFields={!post && <ListingRoomPicker houses={choices} house={house} room={room}
      onHouse={id => { if (id !== house?.id) { setHouseId(id); setRoomId(''); } }}
      onRoom={id => { setHouseId(house.id); setRoomId(id); }} />}
    fields={[
      text('title', 'Tiêu đề', {
        full: true, maxLength: 200, value: customTitle ?? suggestedListingTitle(house, room),
        onChange: event => setCustomTitle(event.target.value),
      }),
      text('description', 'Mô tả thêm', { type: 'post-content', full: true }),
      text('amenities', 'Tiện ích, cách nhau bằng dấu phẩy', { required: false, full: true, defaultValue: (post?.amenities || []).join(', ') }),
    ]} submitDisabled={!post && !room} onSubmit={submit}>
    <Field label="Ảnh phòng (tối đa 12 ảnh)" full style={{ marginTop: 16 }}><input name="postImages" type="file" accept="image/jpeg,image/png,image/webp" multiple /></Field>
    <p>Tin sẽ được gửi xét duyệt sau khi lưu.</p>
  </Editor>;
}

function DialogContent() {
  const app = useApp();
  const { data, dialog: d, role, me, person, room, house, contract, upsert, saveResult, saveRoomSetting, decide, navigate, closeDialog, openDialog, execute, run, logout } = app;
  const save = (collection, item, values) => upsert(collection, { ...item, ...values });
  const houses = ownHouses(data, me), rooms = ownRooms(data, me);
  switch (d.type) {
    case 'viewing-warning': return <div className="viewing-warning">
      <Icon name="calendar-days" />
      <h2 id="app-dialog-title">{d.message}</h2>
      <p>{d.hint}</p>
      <Button variant="primary" onClick={closeDialog}>Đã hiểu</Button>
    </div>;
    case 'help': return <Frame title="Chào bạn, trọDay đây!"><p>Tìm phòng, lưu tin yêu thích, hẹn xem và kết nối bạn ở ghép. Đăng nhập để sử dụng các chức năng của tài khoản.</p></Frame>;
    case 'menu': return <Frame title="Không gian của bạn"><div className="mobile-menu-grid">{NAV[role].map(([view, label, icon]) => <Button key={view} icon={icon} onClick={() => navigate(view)}>{label}</Button>)}</div><div className="form-actions"><Button onClick={app.session ? logout : () => navigate('login')}>{app.session ? 'Đăng xuất' : 'Đăng nhập / Đăng ký'}</Button></div></Frame>;
    case 'notifications': return <Frame title="Thông báo"><Notifications /></Frame>;
    case 'house': {
      const h = house(d.id);
      return <Editor title={h ? 'Chỉnh sửa nhà trọ' : 'Thêm nhà trọ'} initial={h} fields={[text('name', 'Tên nhà trọ'), text('address', 'Địa chỉ đầy đủ', { full: true }), text('areaLabel', 'Khu vực nhà trọ', { type: 'area', mode: 'hierarchical' })]} onSubmit={v => save('houses', h, v)} />;
    }
    case 'room': {
      const r = room(d.id);
      const contractLocked = data.contracts.some(c => c.roomId === r?.id && ['DRAFT', 'ACTIVE', 'CONFIRMED', 'PENDING_CONFIRMATION'].includes(c.status));
      const hasOpenViewing = data.viewings.some(v => v.roomId === r?.id && (
        v.status === 'SCHEDULED' || v.status === 'COMPLETED' && ['WAITING', 'AGREED'].includes(v.decision)
      ));
      return <Editor title={r ? `Sửa phòng ${r.code}` : 'Thêm phòng mới'} initial={r || { houseId: d.houseId || houses[0]?.id, capacity: 2, area: 25, price: 4000000, deposit: 4000000, status: 'AVAILABLE' }} fields={[...(!r ? [select('houseId', 'Nhà trọ', options(houses, h => h.name)), text('code', 'Mã phòng')] : []), number('area', 'Diện tích (m²)', { min: 0.01, max: '99999999.99' }), number('capacity', 'Sức chứa (người)', { min: 1, max: 2147483647, step: 1 }), number('price', 'Giá thuê / tháng (đ)'), number('deposit', 'Tiền đặt cọc (đ)'), ...(!contractLocked ? [select('status', 'Trạng thái', [['AVAILABLE', 'Còn phòng'], ['MAINTENANCE', 'Bảo trì']])] : [])]} onSubmit={v => save('rooms', r, v)}>
        {contractLocked && <p className="muted">Giá niêm yết mới dùng cho hợp đồng mới và đề nghị gia hạn. Giá đã ký được giữ đến hết kỳ thuê.</p>}
        {!contractLocked && hasOpenViewing && <p className="muted">Người thuê có lịch xem đang mở sẽ được thông báo khi giá thay đổi.</p>}
      </Editor>;
    }
    case 'service': {
      const s = data.services.find(s => s.id === d.id);
      return <Editor title={s ? 'Chỉnh sửa dịch vụ' : 'Thêm dịch vụ'} initial={s || { houseId: d.houseId, price: 0, method: 'PER_ROOM' }} fields={[...(!s ? [select('houseId', 'Nhà trọ', options(houses, h => h.name))] : []), text('name', 'Tên dịch vụ'), text('unit', 'Đơn vị tính'), select('method', 'Cách tính', [['METERED', 'Theo đồng hồ'], ['PER_ROOM', 'Theo phòng'], ['PER_PERSON', 'Theo người']]), number('price', 'Đơn giá (đ)')]} onSubmit={v => save('services', s, { ...v, active: s?.active ?? true })}>
        <p className="muted">Thay đổi bảng giá này không làm thay đổi dịch vụ và đơn giá đã ký.</p>
      </Editor>;
    }
    case 'service-price': {
      const s = data.services.find(s => s.id === d.serviceId), entry = data.roomServices.find(x => x.roomId === d.roomId && x.serviceId === d.serviceId);
      return <Editor title={`Giá riêng · ${s?.name}`} initial={{ price: entry?.override ?? s?.price }} fields={[number('price', 'Đơn giá riêng (đ)')]} onSubmit={v => saveRoomSetting(d.roomId, d.serviceId, { active: true, unitPriceOverride: v.price })}><Button onClick={() => run(async () => { await saveRoomSetting(d.roomId, d.serviceId, { unitPriceOverride: null }); closeDialog(); })}>Dùng lại giá của nhà</Button></Editor>;
    }
    case 'listing': {
      const post = data.posts.find(p => p.id === d.id);
      if (!post && data.errors.some(error => error.path === '/houses')) {
        return <Unavailable title="Tạo tin đăng">Chưa tải được danh sách nhà trọ. Hãy tải lại trang và thử lại.</Unavailable>;
      }
      return <ListingEditor post={post} initialRoomId={d.roomId} houses={houses} rooms={rooms} save={save} />;
    }
    case 'viewing': return <ViewingEditor />;
    case 'accept-viewing': {
      const v = data.viewingProposals.find(v => v.id === d.id);
      return <Editor title="Chấp nhận đề nghị xem phòng" onSubmit={() => decide('viewingProposals', d.id, { status: 'ACCEPTED' })} submitLabel="Xác nhận lịch hẹn"><p>{person(v?.tenantId).name} · phòng {room(v?.roomId)?.code} · {v?.time} {dateLabel(v?.date)}</p></Editor>;
    }
    case 'contract-detail': {
      const title = `Chi tiết hợp đồng ${contract(d.id)?.number || ''}`;
      return <DialogList title={title} path={`/contracts/${encodeURIComponent(d.id)}/revisions`}>
        {rows => <Frame title={title}><ContractDetails id={d.id} revisions={rows} /></Frame>}
      </DialogList>;
    }
    case 'contract':
      if (d.id) return <ContractEditor draft={d.draft} />;
      return <DialogList title="Lập hợp đồng" path="/contract-templates">
        {rows => <ContractEditor templates={rows.filter(t => t.active)} />}
      </DialogList>;
    case 'contract-templates': return <DialogList title="Mẫu hợp đồng đang sử dụng" path="/contract-templates">
      {rows => <Frame title="Mẫu hợp đồng đang sử dụng">
        {rows.filter(t => t.active).map(t => <details className="contract-version" key={t.id}>
          <summary>{t.name} · Phiên bản mẫu {t.version}</summary><ContractTerms content={t.content} />
        </details>)}
        {!rows.some(t => t.active) && <Empty title="Chưa có mẫu hợp đồng đang sử dụng" />}
      </Frame>}
    </DialogList>;
    case 'paper-import': return <PaperImportEditor />;
    case 'invoice': return <InvoiceEditor />;
    case 'invoice-batch': return <Frame title="Nhập chỉ số theo nhà"><InvoiceBatch /></Frame>;
    case 'invoice-detail': return <InvoiceDetail />;
    case 'move-in': {
      const c = contract(d.id);
      return <Editor title="Xác nhận vào ở" fields={[text('moveInDate', 'Ngày vào ở', { type: 'date', defaultValue: day() })]} onSubmit={(v, form) => { const memberIds = [...form.querySelectorAll('input[name="memberId"]:checked')].map(input => Number(input.value));if (!memberIds.length) throw new Error('Chọn người thực tế đã vào ở.');return execute(() => send(`/contracts/${c.id}/move-ins`, { ...v, memberIds })); }}><p>Chọn người thực tế vào ở. Lần đầu cần có đại diện.</p>{c.members.filter(m => m.status === 'PLANNED').map(m => <label className="checkbox-row" key={m.id}><input name="memberId" value={m.id} type="checkbox" defaultChecked={m.id === String(c.representativeRoomTenantId) || !c.representativeRoomTenantId} /><span>{m.name}</span></label>)}</Editor>;
    }
    case 'move-out': {
      const c = contract(d.contractId), member = c.members.find(m => m.id === d.id), successors = c.members.filter(m => m.status === 'ACTIVE' && m.tenantId && m.id !== member.id);
      const handover = member.tenantId === c.tenantId && successors.length > 0;
      return <Editor title={handover ? 'Bàn giao đại diện và rời phòng' : 'Ghi nhận rời phòng'} fields={[...(handover ? [select('successorMemberId', 'Đại diện tiếp theo', options(successors, m => m.name))] : [text('moveOutDate', 'Ngày rời phòng', { type: 'date', defaultValue: day() })]), text('reason', 'Lý do', { type: 'textarea', full: true })]} onSubmit={(v, form) => execute(() => handover ? send(`/contracts/${c.id}/representative-handovers`, { ...v, departingMemberId: member.id, consentRecorded: form.elements.consent.checked }) : send(`/contracts/${c.id}/members/${member.id}/move-out`, v))}><p>{member.name} · {room(c.roomId)?.code}</p>{handover && <label className="checkbox-row"><input type="checkbox" name="consent" required /><span>Đã ghi nhận đồng ý bàn giao của các bên, có hiệu lực hôm nay.</span></label>}</Editor>;
    }
    case 'cancel-member': return <Editor title="Hủy thành viên dự kiến" fields={[text('reason', 'Lý do hủy', { type: 'textarea', full: true })]} onSubmit={values => execute(() => send(`/contracts/${d.contractId}/members/${d.id}/cancel`, values))} />;
    case 'contract-feedback': return <Editor title="Góp ý hợp đồng" fields={[text('reason', 'Nội dung cần chỉnh sửa', { type: 'textarea', full: true })]} onSubmit={v => execute(() => send(`/contracts/${d.id}/revision-requests`, v))} submitLabel="Gửi góp ý" />;
    case 'contract-change': return <ChangeEditor />;
    case 'review-change': return <ChangeReview />;
    case 'cancel-change': return <Editor title="Rút đề nghị điều chỉnh" fields={[text('reason', 'Lý do', { type: 'textarea', full: true, required: false })]} onSubmit={v => execute(() => send(`/contract-change-requests/${d.id}/cancel`, v))} submitLabel="Rút đề nghị" />;
    case 'approve-join': return <Editor title="Duyệt yêu cầu thêm người" onSubmit={() => decide('joinRequests', d.id, { status: 'APPROVED' })} submitLabel="Duyệt yêu cầu"><p>Chỉ duyệt khi các bên đã đồng ý và phòng còn đủ sức chứa.</p></Editor>;
    case 'complete-join': return <Editor title="Xác nhận đã vào ở" onSubmit={() => execute(() => send(`/occupant-join-requests/${d.id}/complete`), { key: 'joinRequests:' + d.id })} submitLabel="Xác nhận đã vào ở"><p>Xác nhận khi người được mời đã đến ở thực tế.</p></Editor>;
    case 'cancel-join-hold': return <Editor title="Hủy giữ chỗ" fields={[text('reason', 'Lý do hủy', { type: 'textarea', full: true })]} onSubmit={v => saveResult('joinRequests', () => send(`/occupant-join-requests/${d.id}/cancel-hold`, v), d)} submitLabel="Hủy giữ chỗ" />;
    case 'join': {
      const c = contract(d.id);
      if (role !== 'tenant' || c?.status !== 'ACTIVE' || c.tenantId !== me || c.end < day()) return <Unavailable title="Thêm người ở ghép">Cần hợp đồng đang hiệu lực và quyền đại diện để gửi lời mời.</Unavailable>;
      const peers = [...new Set(data.roommateInvites.filter(i => i.status === 'ACCEPTED').map(i => i.senderId === me ? i.receiverId : i.senderId))];
      const firstDay = c.start > day() ? c.start : day();
      return <Editor title="Mời thêm người ở ghép" initial={{ plannedMoveInDate: firstDay }} beforeFields={<p>Phòng {room(c.roomId)?.code || `#${c.roomId}`} · Hợp đồng {c.number}. Người được mời đồng ý trước khi chủ trọ duyệt.</p>} fields={[
        ...(peers.length ? [select('applicantId', 'Bạn đã kết nối', [['', 'Chọn kết nối nếu có'], ...peers.map(id => [id, person(id).name])], { required: false })] : []),
        text('applicantContact', 'Email hoặc số điện thoại đăng nhập của người được mời', { required: !peers.length, maxLength: 150, full: true }),
        text('plannedMoveInDate', 'Ngày dự kiến vào ở', { type: 'date', min: firstDay, max: c.end }),
        text('message', 'Lời nhắn', { required: false, type: 'textarea', full: true }),
      ]} submitLabel="Đồng ý và gửi lời mời" onSubmit={v => {
        const contact = v.applicantContact.trim();
        if (Boolean(v.applicantId) === Boolean(contact)) throw new Error('Chọn một kết nối hoặc nhập email/số điện thoại đăng nhập.');
        if (v.message.length > 2000) throw new Error('Lời nhắn dài tối đa 2.000 ký tự.');
        return saveResult('joinRequests', () => send('/occupant-join-requests', {
          contractId: c.id, ...(contact ? { applicantContact: contact } : { applicantId: v.applicantId }),
          plannedMoveInDate: v.plannedMoveInDate, message: v.message, representativeConsent: true,
        }));
      }} />;
    }
    case 'room-search-profile': {
      const fields = roomSearchFields.map(f => text(f.name, f.label, {
        required: false,
        type: f.kind === 'textarea' ? 'textarea' : 'text',
        full: ['list', 'textarea'].includes(f.kind),
        inputMode: f.kind === 'integer' ? 'numeric' : f.kind === 'decimal' ? 'decimal' : undefined,
        placeholder: f.placeholder,
        maxLength: f.maxLength,
      }));
      return <Editor title={data.roomSearchProfile ? 'Sửa hồ sơ tìm trọ' : 'Tạo hồ sơ tìm trọ'}
        initial={roomSearchDraft(data.roomSearchProfile)} fields={[...fields.slice(0, 2), text('areaLabel', 'Khu vực mong muốn', { type: 'area', mode: 'hierarchical', required: false }), ...fields.slice(2)]} submitLabel="Lưu và tìm phòng"
        beforeFields={<p className="muted">Nhập ít nhất một nhu cầu. Phân cách các tiện ích bằng dấu phẩy.</p>}
        onSubmit={async values => {
          const body = roomSearchProfileBody(values);
          await execute(() => send(roomSearchProfilePath, body, 'PUT'), { refresh: false });
          await d.onApply();
        }} />;
    }
    case 'roommate-profile':
    case 'lifestyles':
      return <Frame title={data.roommateProfile ? 'Sửa hồ sơ ở ghép' : 'Tạo hồ sơ ở ghép'}><RoommateProfileForm /></Frame>;
    case 'chat-settings': return <Editor title="Thông báo hội thoại" fields={[select('muted', 'Thông báo tin nhắn mới', [['', 'Không thay đổi'], ['true', 'Tắt thông báo'], ['false', 'Bật thông báo']], { required: false })]} onSubmit={v => v.muted === '' ? Promise.resolve() : execute(() => send(`/conversations/${d.id}/preferences`, { muted: v.muted === 'true' }, 'PATCH'), { refresh: false })} />;
    case 'review': return <Editor title="Đánh giá phòng đã thuê" fields={[select('rating', 'Mức độ hài lòng', [5, 4, 3, 2, 1].map(n => [n, `${n} / 5`])), text('content', 'Chia sẻ trải nghiệm', { type: 'textarea', full: true })]} onSubmit={v => execute(() => send('/reviews', { ...v, rating: Number(v.rating), roomId: d.roomId, contractId: d.contractId, roomTenantId: d.memberId }))} submitLabel="Gửi đánh giá" />;
    case 'moderate-review': return <Editor title="Ẩn đánh giá" fields={[text('reason', 'Lý do ẩn', { type: 'textarea', full: true })]} onSubmit={v => execute(() => send(`/admin/reviews/${d.id}/moderation`, { decision: 'HIDE', reason: v.reason }))} />;
    case 'roommate-person': {
      const p = data.roommateProfiles[d.id], receiver = p?.tenantId;
      if (!receiver) return <Unavailable title={`Hồ sơ #${d.id}`}>Chưa có thông tin tài khoản để gửi lời mời kết nối. {p?.location} · {money(p?.budgetMin)} — {money(p?.budgetMax)}.</Unavailable>;
      return <Editor title={p.displayName || person(receiver).name} fields={[text('message', 'Lời chào', { type: 'textarea', full: true })]} onSubmit={async v => { await execute(() => send('/roommate-requests', { ...v, receiverId: receiver, ...(p.housingStatus === 'IN_SYSTEM' ? { targetContractId: p.targetContractId } : {}), scenario: p.housingStatus === 'IN_SYSTEM' ? 'JOIN_SYSTEM_ROOM' : p.housingStatus === 'EXTERNAL' ? 'JOIN_EXTERNAL_HOME' : 'SEARCH_TOGETHER' }), { refresh: false }); navigate('roommates', 'outgoing'); }} submitLabel="Gửi lời mời" />;
    }
    case 'share-post': {
      const invites = data.roommateInvites.filter(i => i.status === 'ACCEPTED');
      if (!invites.length) return <Unavailable title="Chia sẻ phòng">Hãy kết nối với một người bạn ở ghép trước.</Unavailable>;
      return <Editor title="Chia sẻ phòng cho bạn ghép" fields={[select('inviteId', 'Gửi cho', options(invites, i => person(i.senderId === me ? i.receiverId : i.senderId).name))]} onSubmit={v => execute(async () => { const c = await send(`/roommate-requests/${v.inviteId}/conversation`); return send(`/conversations/${c.id}/post-shares`, { postId: d.postId, clientMessageKey: crypto.randomUUID() }); }, { refresh: false })} submitLabel="Chia sẻ phòng" />;
    }
    case 'report': return <Editor title="Báo cáo tin đăng" fields={[text('reason', 'Nội dung cần kiểm tra', { type: 'textarea', full: true })]} onSubmit={v => save('reports', null, { ...v, postId: d.postId })} submitLabel="Gửi báo cáo" />;
    case 'resolve-report': return <Editor title="Xử lý báo cáo" fields={[select('decision', 'Hướng xử lý', [['INVESTIGATE', 'Tiếp nhận điều tra'], ['RESOLVE', 'Đã giải quyết'], ['DISMISS', 'Không đủ căn cứ']]), text('resolution', 'Kết luận', { type: 'textarea', full: true })]} onSubmit={v => execute(() => send(`/admin/reports/${d.id}/decision`, v))} />;
    case 'identity': return <IdentityEditor />;
    case 'house-proof': return <HouseProofEditor />;
    case 'verification': return <VerificationDetail />;
    case 'template': {
      const t = data.templates.find(t => t.id === d.id);
      return <Editor title={t ? 'Xem và sửa mẫu hợp đồng' : 'Thêm mẫu hợp đồng'} initial={t}
        beforeFields={t && <p className="template-note">Bạn đang xem phiên bản v{t.version}. Khi lưu, hệ thống sẽ tạo phiên bản mới và giữ lại bản này.</p>}
        fields={[
          text('name', 'Tên mẫu', { full: true, maxLength: 200, disabled: !!t, placeholder: 'Ví dụ: Hợp đồng thuê phòng theo tháng' }),
          text('content', 'Điều khoản', { type: 'contract-content' }),
        ]}
        submitLabel={t ? 'Lưu phiên bản mới' : 'Tạo mẫu hợp đồng'}
        onSubmit={v => save('templates', null, { name: t?.name || v.name.trim(), content: v.content })} />;
    }
    case 'user-lock': {
      const locked = data.lockedUsers.includes(d.id);
      return <Editor title={locked ? 'Mở khóa tài khoản' : 'Khóa tài khoản'} fields={[text('reason', 'Lý do', { type: 'textarea', full: true })]} onSubmit={v => execute(() => send(`/admin/users/${d.id}/${locked ? 'unlock' : 'lock'}`, v))}><p>{person(d.id).name}</p></Editor>;
    }
    case 'decision': return <Editor title={d.title} fields={d.reason ? [text('reason', 'Lý do / ghi chú', { type: 'textarea', full: true })] : []} onSubmit={v => decide(d.collection, d.id, { ...v, status: d.status })} submitLabel="Xác nhận"><p>{d.title}?</p></Editor>;
    default: return <Unavailable title="trọDay">Nội dung không còn khả dụng.</Unavailable>;
  }
}

function ViewingEditor() {
  const { data, dialog: d, role, me, house, room, person, saveResult } = useApp();
  const [selection, setSelection] = useState({ houseId: '', roomId: '', conversationId: '' });
  const requestKey = useRef(crypto.randomUUID());
  const landlord = role === 'landlord';
  const posts = publicPosts(data).filter(p => room(p.roomId)?.status === 'AVAILABLE');
  const conversations = data.conversations.filter(c => c.type === 'ROOM_INQUIRY' &&
    c.users.includes(me) && c.users.length === 2 && room(c.roomId)?.status === 'AVAILABLE' &&
    posts.some(p => p.id === c.postId && p.roomId === c.roomId));
  const post = !d.conversationId && (d.postId
    ? posts.find(p => p.id === d.postId)
    : d.roomId && posts.find(p => p.roomId === d.roomId));
  const candidates = d.conversationId
    ? conversations.filter(c => c.id === d.conversationId)
    : landlord ? conversations : [];
  const picking = landlord && !d.conversationId && !post;
  const roomLabel = rid => [house(room(rid).houseId)?.name, 'Phòng ' + room(rid).code].filter(Boolean).join(' · ');
  const eligibleRooms = new Set(candidates.map(c => c.roomId));
  const houses = picking ? listingHouses(ownHouses(data, me).map(h => ({
    ...h, rooms: data.rooms.filter(r => r.houseId === h.id && eligibleRooms.has(r.id)),
  }))).filter(h => h.rooms.length) : [];
  const { house: selectedHouse, room: selectedRoom } = listingSelection(houses, selection.houseId, selection.roomId);
  const viewers = new Map();
  for (const c of candidates) {
    if (c.roomId !== selectedRoom?.id) continue;
    const tenantId = c.users.find(u => u !== me);
    if (!viewers.has(tenantId)) viewers.set(tenantId, {
      id: c.id, label: person(tenantId).name, detail: 'Mã người dùng #' + tenantId,
    });
  }
  const choices = [...viewers.values()];
  const viewer = choices.find(item => item.id === selection.conversationId);

  if (picking && !houses.length) return <Unavailable title="Tạo lịch xem phòng">Chưa có người nhắn tin về phòng trống đang đăng cho thuê. Bạn có thể tạo lịch sau khi người thuê liên hệ qua tin đăng.</Unavailable>;
  if (!post && !candidates.length) return <Unavailable title="Hẹn xem phòng">Phòng trong bài đăng hoặc hội thoại cần còn trống để hẹn xem.</Unavailable>;
  return <Editor title={landlord ? 'Tạo lịch xem phòng' : 'Đề nghị lịch xem phòng'} initial={{ contextId: candidates[0]?.id, date: day(1), time: '17:00', duration: 60 }}
    submitDisabled={picking && !viewer}
    beforeFields={picking ? <div className="form-grid viewing-picker">
      <SearchChoice label="Nhà trọ" placeholder="Tìm theo tên hoặc địa chỉ" choices={houses} selected={selectedHouse}
        onSelect={houseId => { if (houseId !== selection.houseId) setSelection({ houseId, roomId: '', conversationId: '' }); }} />
      <SearchChoice key={'room-' + selectedHouse?.id} label="Phòng" placeholder={selectedHouse ? 'Tìm theo mã phòng' : 'Chọn nhà trọ trước'}
        choices={selectedHouse?.rooms || []} selected={selectedRoom} disabled={!selectedHouse}
        onSelect={roomId => { if (roomId !== selection.roomId) setSelection({ ...selection, roomId, conversationId: '' }); }} />
      <SearchChoice key={'viewer-' + selectedRoom?.id} label="Người xem" placeholder={selectedRoom ? 'Tìm theo tên người xem' : 'Chọn phòng trước'}
        choices={choices} selected={viewer} disabled={!selectedRoom}
        onSelect={conversationId => setSelection({ ...selection, conversationId })} />
      <small>Chỉ hiển thị phòng trống đang đăng cho thuê và người đã nhắn tin về phòng đó.</small>
    </div> : post && <div className="viewing-room-summary"><Icon name="building-2" /><div><strong>{post.title}</strong><small>{roomLabel(post.roomId)}</small></div></div>}
    fields={[
      ...(d.conversationId ? [select('contextId', 'Phòng đã trao đổi', options(candidates, c => `${roomLabel(c.roomId)} · ${person(c.users.find(u => u !== me)).name}`), { full: true })] : []),
      text('date', 'Ngày xem', { type: 'date', min: day() }),
      text('time', 'Giờ hẹn', { type: 'time' }),
      select('duration', 'Thời lượng', [30, 60, 90, 120].map(n => [n, `${n} phút`])),
      text('notes', 'Lời nhắn', { required: false, type: 'textarea', maxLength: 2000, full: true }),
    ]} onSubmit={v => {
    if (Date.parse(`${v.date}T${v.time}:00+07:00`) <= Date.now()) throw new Error('Chọn thời gian hẹn trong tương lai.');
    return saveResult(landlord ? 'viewings' : 'viewingProposals', async () => {
      const c = post ? await send('/conversations/room-inquiries', { postId: post.id }) : candidates.find(x => x.id === (picking ? viewer?.id : v.contextId));
      const users = c?.users || c?.participants?.map(p => id(p.userId));
      if (users?.length !== 2 || !users.includes(me) || (post && id(c.roomId) !== post.roomId)) throw new Error('Không tìm được hội thoại phù hợp với phòng này.');
      return send(landlord ? '/viewings' : '/viewing-proposals', { conversationId: c.id, roomId: post?.roomId || c.roomId, ...(landlord ? { tenantId: users.find(u => u !== me) } : { clientRequestKey: requestKey.current }), startsAt: `${v.date}T${v.time}:00+07:00`, durationMinutes: Number(v.duration), notes: v.notes });
    });
  }} submitLabel={landlord ? 'Tạo lịch hẹn' : 'Gửi đề nghị'} />;
}
function DialogList({ title, path, children }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError('');
    allPages(path, { signal: controller.signal }).then(value => {
      if (!controller.signal.aborted) setRows(list(value).map(row => ({ ...row, id: id(row.id) })));
    }).catch(e => {
      if (!controller.signal.aborted) setError(e.message);
    });
    return () => controller.abort();
  }, [path, retry]);
  if (rows) return children(rows);
  return <Frame title={title}>{error
    ? <div role="alert">{error} <Button onClick={() => setRetry(n => n + 1)}>Thử lại</Button></div>
    : <p role="status">Đang tải dữ liệu…</p>}</Frame>;
}

function ContractEditor({ templates = [], draft }) {
  const { data, dialog: d, execute, room, house } = useApp();
  const c = data.contracts.find(c => c.id === d.id);
  const eligible = data.viewings
    .filter(v => v.status === 'COMPLETED' && v.decision === 'AGREED')
    .map(v => {
      const unit = room(v.roomId);
      const building = house(unit?.houseId || String(v.houseId));
      const tenant = data.profiles[v.tenantId]?.fullName || 'Chưa có tên người thuê';
      const houseName = building?.name || 'Nhà trọ';
      const roomName = unit?.code ? 'Phòng ' + unit.code : 'Chưa có số phòng';
      return {
        id: v.id,
        rent: unit?.price,
        label: `Lịch #${v.id} · ${houseName} · ${roomName} · ${tenant}`,
        compactLabel: `Lịch #${v.id} · ${roomName}`,
        houseAndTenant: `${houseName} · ${tenant}`,
        detail: [v.time, dateLabel(v.date), building?.address].filter(Boolean).join(' · '),
      };
    });
  const [templateId, setTemplateId] = useState(templates[0]?.id || '');
  const [appliedTemplateId, setAppliedTemplateId] = useState(templateId);
  const [terms, setTerms] = useState(draft?.content || (c ? '' : templates[0]?.content || ''));
  const template = templates.find(t => t.id === templateId);
  const [viewingId, setViewingId] = useState(d.viewingId || eligible[0]?.id || '');
  const selected = eligible.find(v => v.id === viewingId);
  const [compact, setCompact] = useState(() => window.matchMedia('(max-width: 650px)').matches);
  useEffect(() => {
    const screen = window.matchMedia('(max-width: 650px)');
    const resize = () => setCompact(screen.matches);
    screen.addEventListener('change', resize);
    return () => screen.removeEventListener('change', resize);
  }, []);
  const [impact, setImpact] = useState(null);
  const [impactError, setImpactError] = useState('');
  const selectViewing = nextId => {
    if (nextId === viewingId) return;
    setViewingId(nextId);
    setImpact(null);
    setImpactError('');
  };
  useEffect(() => {
    if (c || !viewingId) return;
    let active = true;
    request(`/viewings/${viewingId}/contract-impact`)
      .then(value => { if (active) setImpact(value); })
      .catch(error => { if (active) setImpactError(error.message || 'Không tải được bảng giá dịch vụ.'); });
    return () => { active = false; };
  }, [c?.id, viewingId]);
  if (d.id && (!c || !draft)) return <Unavailable title="Chỉnh sửa hợp đồng">Người thuê cần gửi góp ý để tạo bản nháp chỉnh sửa trước khi gửi lại hợp đồng.</Unavailable>;
  if (!c && !eligible.length) return <Unavailable title="Lập hợp đồng">Chưa có lịch đã xem mà người thuê đồng ý thuê.</Unavailable>;
  const rent = draft ? room(c.roomId)?.price ?? draft.rentAmount : impact?.rentAmount ?? selected?.rent;
  const hasRent = rent != null && rent !== '' && Number.isFinite(Number(rent)) && Number(rent) >= 0;
  const initial = draft ? { start: draft.startDate, end: draft.endDate, deposit: draft.depositAmount } : { number: `HD-${Date.now()}`, start: day(), end: day(365) };
  const fields = [
    ...(!c ? [text('number', 'Số hợp đồng', { full: true })] : []),
    text('start', 'Ngày bắt đầu', { type: 'date' }),
    text('end', 'Ngày kết thúc', { type: 'date' }),
    number('deposit', 'Tiền đặt cọc (đ)'),
    text('terms', 'Điều khoản', { type: 'contract-content', editorKey: 'terms-' + appliedTemplateId, value: terms, onChange: setTerms }),
  ];
  const submit = v => {
    if (v.end <= v.start) throw new Error('Ngày kết thúc phải sau ngày bắt đầu.');
    if (!c && templateId !== appliedTemplateId) throw new Error('Hãy dùng nội dung mẫu vừa chọn hoặc chọn Tự soạn để giữ điều khoản đã nhập.');
    const body = { startDate: v.start, endDate: v.end, rentAmount: Number(rent), depositAmount: v.deposit, content: v.terms };
    return execute(async () => { if (!c) return send('/contracts', { ...body, contractNumber: v.number, viewingId, ...(templateId ? { templateId } : {}) }); await send(`/contracts/${c.id}/revisions/${draft.id}`, body, 'PATCH'); return send(`/contracts/${c.id}/revisions/${draft.id}/submit`); });
  };
  return <Editor title={c ? 'Chỉnh sửa và gửi lại hợp đồng' : 'Lập hợp đồng từ lịch đã xem'}
    initial={initial} fields={fields} onSubmit={submit} submitLabel="Gửi hợp đồng xác nhận"
    submitDisabled={!hasRent || (!c && (!selected || !impact))}
    layout={inputs => <div className="contract-form-body">
      {!c && <div className="contract-viewing">
        <SearchChoice label="Lịch đủ điều kiện" placeholder="Tìm mã lịch, nhà trọ, phòng hoặc người thuê…"
          choices={eligible} selected={compact && selected ? { ...selected, label: selected.compactLabel } : selected} onSelect={selectViewing} />
        {selected && <div className="contract-viewing-detail">
          <Icon name="calendar" /><div><strong>{selected.houseAndTenant}</strong>{selected.detail}</div>
        </div>}
      </div>}
      <div className="contract-form-columns">
        <section>
          <h3>Thông tin hợp đồng</h3>
          <div className="form-grid">
            {inputs.number}{inputs.start}{inputs.end}
            <Field label="Tiền phòng / tháng (đ)">
              <input name="rent" readOnly value={hasRent ? money(rent) : ''} placeholder="Chưa có giá phòng" />
            </Field>
            {inputs.deposit}
          </div>
          <div className="contract-prices">
            <h3>Dịch vụ kèm hợp đồng</h3>
            {draft || (selected && impact)
              ? <ServiceTerms terms={draft?.serviceTerms ?? impact?.serviceTerms} />
              : !selected ? <p>Chọn lịch để xem bảng giá dịch vụ.</p>
              : impactError ? <p role="alert" className="form-error">{impactError}</p>
              : <p>Đang tải bảng giá dịch vụ…</p>}
            {selected && impact && <p>Phòng có {impact.futureViewingsCount} lịch xem sắp tới và {impact.pendingProposalsCount} đề nghị đang chờ.</p>}
          </div>
        </section>
        <section>
          <h3>Nội dung hợp đồng</h3>
          {!c && <>
            <Field label="Mẫu hợp đồng"><select name="templateId" value={templateId} onChange={e => {
              const next = templates.find(t => t.id === e.target.value);
              setTemplateId(e.target.value);
              if (!next) setAppliedTemplateId('');
              if (next && (!terms || terms === templates.find(t => t.id === appliedTemplateId)?.content)) {
                setTerms(next.content);
                setAppliedTemplateId(next.id);
              }
            }}><option value="">Tự soạn</option>{templates.map(t => <option key={t.id} value={t.id}>{t.name} · Phiên bản mẫu {t.version}</option>)}</select></Field>
            {template && <details className="contract-version"><summary>Xem nội dung mẫu</summary><ContractTerms content={template.content} /></details>}
            {template && template.id !== appliedTemplateId && <Button onClick={() => { setTerms(template.content); setAppliedTemplateId(template.id); }}>Thay điều khoản bằng nội dung mẫu</Button>}
          </>}
          {inputs.terms}
        </section>
      </div>
    </div>} />;
}
function useTransferOptions(contractId) {
  const [targets, setTargets] = useState([]), [error, setError] = useState('');
  useEffect(() => {
    if (!contractId) return;
    let active = true;
    setTargets([]);
    setError('');
    allPages(`/contracts/${contractId}/transfer-options`)
      .then(rows => { if (active) setTargets(list(rows)); })
      .catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [contractId]);
  return { targets, error };
}

function ChangeEditor() {
  const { data, dialog: d, execute } = useApp(), c = data.contracts.find(c => c.id === d.id);
  const [type, setType] = useState(d.changeType || 'RENEWAL');
  const { targets, error } = useTransferOptions(type === 'TRANSFER' ? c?.id : null);
  if (!c) return <Unavailable title="Điều chỉnh hợp đồng">Hợp đồng không còn khả dụng.</Unavailable>;
  return <Editor title="Đề nghị điều chỉnh hợp đồng" initial={{ effective: day(), newEnd: c.end }} beforeFields={<Field label="Loại đề nghị"><select name="type" value={type} onChange={e => setType(e.target.value)}>{[['RENEWAL', 'Gia hạn'], ['TRANSFER', 'Chuyển phòng'], ['TERMINATION', 'Kết thúc']].map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select></Field>} fields={[text('effective', 'Ngày hiệu lực', { type: 'date', min: c.start }), ...(type === 'RENEWAL' ? [text('newEnd', 'Ngày kết thúc mới', { type: 'date', min: c.end })] : []), ...(type === 'TRANSFER' ? [select('targetRoomId', 'Phòng đích cùng chủ', [['', 'Chọn phòng trống'], ...targets.map(r => [r.roomId, r.code])]), text('transferEnd', 'Ngày kết thúc tại phòng mới', { type: 'date' }), text('transferContent', 'Điều khoản tại phòng mới', { type: 'textarea', full: true })] : []), text('reason', 'Lý do điều chỉnh', { type: 'textarea', full: true })]} onSubmit={v => {
    if (type === 'RENEWAL' && v.newEnd <= c.end) throw new Error('Ngày kết thúc mới phải sau thời hạn hiện tại.');
    if (type === 'TRANSFER' && (!v.targetRoomId || v.transferEnd < v.effective)) throw new Error('Chọn phòng đích và ngày kết thúc từ ngày hiệu lực trở đi.');
    return execute(() => send(`/contracts/${c.id}/change-requests`, { type, baseRevisionId: c.currentRevisionId, effectiveDate: v.effective, ...(type === 'RENEWAL' ? { newEndDate: v.newEnd } : {}), ...(type === 'TRANSFER' ? { targetRoomId: v.targetRoomId, proposal: { content: v.transferContent, endDate: v.transferEnd } } : {}), reason: v.reason }));
  }} submitLabel="Gửi đề nghị">
    <p>Bạn sẽ xác nhận phương án sau khi chủ trọ gửi lại.</p>
    {type === 'TRANSFER' && error && <p role="alert">{error}</p>}
  </Editor>;
}

function ChangeProposalEditor({ change, currentContract, details }) {
  const { execute, room } = useApp();
  const transfer = change.type === 'TRANSFER', renewal = change.type === 'RENEWAL';
  const { targets, error } = useTransferOptions(transfer ? change.contractId : null);
  const originalTarget = String(change.targetRoomId || '');
  const [targetRoomId, setTargetRoomId] = useState(originalTarget);
  const target = targets.find(item => String(item.roomId) === targetRoomId);
  const proposal = change.proposal || {};
  const rent = targetRoomId === originalTarget ? proposal.rent_amount : target?.rentAmount;
  const deposit = targetRoomId === originalTarget ? proposal.deposit_amount : target?.depositAmount;
  const initial = {
    effectiveDate: change.effective, newEndDate: change.newEndDate,
    endDate: proposal.end_date, content: proposal.content,
  };
  const fields = [
    text('effectiveDate', 'Ngày hiệu lực', { type: 'date', min: currentContract?.start }),
    ...(renewal ? [text('newEndDate', 'Ngày kết thúc mới', { type: 'date', min: currentContract?.end })] : []),
    ...(transfer ? [
      text('endDate', 'Ngày kết thúc tại phòng mới', { type: 'date' }),
      text('content', 'Điều khoản tại phòng mới', { type: 'contract-content' }),
    ] : []),
  ];
  const submit = values => {
    const amendment = {};
    if (values.effectiveDate !== initial.effectiveDate) amendment.effectiveDate = values.effectiveDate;
    if (renewal && values.newEndDate !== initial.newEndDate) amendment.newEndDate = values.newEndDate;
    if (transfer) {
      if (targetRoomId !== originalTarget) amendment.targetRoomId = targetRoomId;
      const terms = {};
      if (values.endDate !== initial.endDate) terms.endDate = values.endDate;
      if (values.content !== initial.content) terms.content = values.content;
      if (Number(values.rentAmount) !== Number(proposal.rent_amount) || targetRoomId !== originalTarget) terms.rentAmount = values.rentAmount;
      if (Number(values.depositAmount) !== Number(proposal.deposit_amount) || targetRoomId !== originalTarget) terms.depositAmount = values.depositAmount;
      if (Object.keys(terms).length) amendment.proposal = terms;
    }
    return execute(() => send(`/contract-change-requests/${change.id}/decision`, {
      decision: 'APPROVE', proposalHash: change.proposalHash,
      ...(Object.keys(amendment).length ? { amendment } : {}),
    }));
  };
  return <Editor title="Xem và gửi phương án" submitLabel="Gửi phương án cho người thuê" initial={initial} fields={fields} onSubmit={submit}
    beforeFields={<>
      <h3>Đề nghị của người thuê</h3>
      {details}
      <h3>Phương án gửi lại</h3>
      {transfer && <Field label="Phòng đích cùng chủ"><select value={targetRoomId} onChange={e => setTargetRoomId(e.target.value)} required>
        {!targets.some(item => String(item.roomId) === originalTarget) &&
          <option value={originalTarget}>{room(originalTarget)?.code || `#${originalTarget}`}</option>}
        {targets.map(item => <option key={item.roomId} value={item.roomId}>{item.code}</option>)}
      </select></Field>}
    </>}>
    {transfer && targetRoomId !== originalTarget && <ServiceTerms terms={target?.serviceTerms} />}
    {transfer && <div className="form-grid" key={targetRoomId}>
      <Field label="Tiền thuê (đ)"><input name="rentAmount" type="number" min="0" step="0.01" defaultValue={rent} required /></Field>
      <Field label="Tiền cọc (đ)"><input name="depositAmount" type="number" min="0" step="0.01" defaultValue={deposit} required /></Field>
    </div>}
    {error && <p role="alert">{error}</p>}
  </Editor>;
}

function ChangeReview() {
  const { data, dialog, room, role, me, contract, execute } = useApp();
  const change = data.changeRequests.find(row => row.id === dialog.id);
  if (!change) return <Unavailable title="Điều chỉnh hợp đồng">Yêu cầu không còn khả dụng.</Unavailable>;
  const { id, status, proposalHash, proposedRevisionId, proposal } = change;
  const action = status === 'PENDING' && role === 'landlord' ? 'decision'
    : status === 'APPROVED_WAITING_CONFIRMATION' && role === 'tenant' && contract(change.contractId)?.tenantId === me ? 'confirm'
    : status === 'READY_TO_APPLY' && role === 'landlord' ? 'apply' : null;
  const label = { confirm: 'Xác nhận phương án', apply: 'Áp dụng thay đổi' }[action];
  const details = <div className="stack">
    <p>Ngày hiệu lực {dateLabel(change.effective)}</p>
    {change.newEndDate && <p>Ngày kết thúc mới {dateLabel(change.newEndDate)}.</p>}
    {proposal?.priceFrom && <p>Giá kỳ gia hạn áp dụng từ {dateLabel(proposal.priceFrom)}.</p>}
    {proposal?.serviceTerms && <ServiceTerms terms={proposal.serviceTerms} />}
    {change.targetRoomId && <p>Phòng đích {room(String(change.targetRoomId))?.code || `#${change.targetRoomId}`} · Kết thúc {dateLabel(proposal?.end_date)}</p>}
    {proposal?.rent_amount != null && <p>Tiền thuê {money(proposal.rent_amount)} · Tiền cọc {money(proposal.deposit_amount)}</p>}
    {proposal?.content && <ContractTerms content={proposal.content} />}
    <p>Lý do: {change.note}</p>
    {change.rejectionReason && <p>Lý do từ chối: {change.rejectionReason}</p>}
  </div>;
  if (action === 'decision') return <ChangeProposalEditor key={proposalHash} change={change} currentContract={contract(change.contractId)} details={details} />;
  if (!action || (action === 'apply' && change.effective > day())) return <Frame title="Phương án điều chỉnh">
    {details}{action === 'apply' && <p>Có thể áp dụng từ {dateLabel(change.effective)}.</p>}
  </Frame>;
  const body = action === 'confirm' ? { proposedRevisionId, proposalHash } : {};
  return <Editor title={label} submitLabel={label} onSubmit={() => execute(() => send(`/contract-change-requests/${id}/${action}`, body))}>
    {details}
  </Editor>;
}
function InvoiceEditor() {
  const { data, dialog } = useApp();
  const invoice = data.invoices.find(i => i.id === dialog.id);
  return invoice ? <SavedInvoiceEditor invoice={invoice} /> : <NewInvoiceEditor />;
}

function NewInvoiceEditor() {
  const { data, me, room, saveResult, route } = useApp();
  const contracts = data.contracts.filter(c => c.ownerId === me && c.status === 'ACTIVE');
  const activeHouses = new Set(contracts.map(c => c.houseId));
  const houses = ownHouses(data, me)
    .filter(h => activeHouses.has(h.id) || h.id === route.listQuery.houseId)
    .map(h => ({ id: h.id, label: h.name, detail: h.address }));
  const [houseId, setHouseId] = useState(route.listQuery.houseId || (houses.length === 1 ? houses[0].id : ''));
  const [roomId, setRoomId] = useState('');
  const selectedHouse = houses.find(h => h.id === houseId);
  const rooms = contracts.filter(c => c.houseId === selectedHouse?.id).map(c => {
    const representative = c.members.find(m => c.representativeRoomTenantId != null
      ? m.id === id(c.representativeRoomTenantId) : c.tenantId && m.tenantId === c.tenantId);
    return {
      id: c.roomId, contractId: c.id, contractNumber: c.number,
      label: room(c.roomId)?.code || `Phòng #${c.roomId}`, detail: representative?.name || '',
    };
  }).sort((a, b) => a.label.localeCompare(b.label, 'vi', { numeric: true }));
  const selectedRoom = rooms.find(r => r.id === roomId);
  const contractId = selectedRoom?.contractId;
  const [month, setMonth] = useState(day().slice(0, 7));
  const [readings, setReadings] = useState({});
  const [extras, setExtras] = useState([]);
  const [payerId, setPayerId] = useState('');
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState(null);
  const period = month ? `${month}-01` : '';
  const key = `${contractId}:${period}:${reload}`;

  useEffect(() => {
    if (!contractId || !period) return;
    const controller = new AbortController();
    request(`/contracts/${contractId}/invoice-preview?billingPeriod=${encodeURIComponent(period)}`, { signal: controller.signal })
      .then(data => {
        if (controller.signal.aborted) return;
        const preview = parseInvoicePreview(data);
        if (preview?.contractId !== contractId || id(data.roomId) !== roomId || preview.billingPeriod !== period) {
          setResult({ key, error: 'Không tải được các khoản thu đúng phòng và kỳ thu. Vui lòng thử lại.' });
          return;
        }
        setResult({ key, preview });
      })
      .catch(error => {
        if (!controller.signal.aborted) setResult({ key, error: error.message });
      });
    return () => controller.abort();
  }, [contractId, roomId, period, key]);

  if (!contracts.length) return <Unavailable title="Tạo hóa đơn">Cần có hợp đồng đang hiệu lực.</Unavailable>;

  const current = result?.key === key ? result : null;
  const preview = current?.preview;
  const payer = preview?.payers.find(p => p.id === payerId)
    || preview?.payers.find(p => p.id === preview.defaultPayerId) || preview?.payers[0];
  const serviceLines = preview?.services.map(s => serviceInvoiceLine(s, preview.occupantCountAtBilling, readings[s.roomServiceId])) || [];
  const complete = serviceLines.every(Boolean);
  const automaticLines = preview ? [roomRentLine(preview), ...serviceLines.filter(Boolean)] : [];
  const total = Number(invoiceServiceTotal(automaticLines)) + totalInvoice({ items: extras });
  const changeReading = (serviceId, field, value) => setReadings(rows => ({ ...rows, [serviceId]: { ...rows[serviceId], [field]: value } }));
  const changeRoom = nextRoomId => {
    if (nextRoomId === roomId) return;
    setRoomId(nextRoomId);
    setResult(null);
    setReadings({});
    setExtras([]);
    setPayerId('');
  };
  const save = values => {
    if (!preview || !payer || !complete) throw new Error('Hãy chọn người thanh toán và nhập các chỉ số hợp lệ.');
    if (extras.some(i => !i.name.trim() || i.quantity <= 0 || i.price < 0)) throw new Error('Kiểm tra các khoản thu khác.');
    const manual = extras.map(i => ({ type: 'OTHER', name: i.name, unit: 'lần', quantity: i.quantity, unitPrice: i.price }));
    return saveResult('invoices', () => send('/invoices', {
      contractId, billingPeriod: period, dueDate: values.due, payerRoomTenantId: payer.id,
      previewVersion: preview.previewVersion, items: [...automaticLines, ...manual],
    }));
  };

  return <Editor title="Tạo hóa đơn" onSubmit={save} submitLabel="Lưu hóa đơn nháp"
    submitDisabled={!preview || !payer || !complete}
    actionSummary={preview && <div className="invoice-total">
      <span>{complete ? 'Tổng cộng' : 'Tạm tính'}</span><strong>{money(total)}</strong>
    </div>}>
    <div className="invoice-body">
      <section className="invoice-info">
        <h3>Thông tin hóa đơn</h3>
        <div className="form-grid invoice-picker">
          <SearchChoice label="Nhà trọ" placeholder="Tìm theo tên hoặc địa chỉ" choices={houses} selected={selectedHouse}
            onSelect={next => { if (next !== houseId) { setHouseId(next); changeRoom(''); } }} />
          <SearchChoice key={houseId} label="Phòng" choices={rooms} selected={selectedRoom}
            placeholder={!selectedHouse ? 'Chọn nhà trọ trước' : rooms.length ? 'Tìm mã phòng hoặc người đại diện' : 'Chưa có phòng đang thuê'}
            disabled={!rooms.length} onSelect={changeRoom} />
          {selectedRoom && <div className="invoice-contract" role="status">
            <Icon name="file-text" width={16} height={16} />
            <span>Mã hợp đồng</span>
            <strong>{selectedRoom.contractNumber || 'Chưa có mã'}</strong>
          </div>}
          {selectedHouse && !rooms.length && <small className="muted" role="status">Nhà này chưa có hợp đồng đang hiệu lực. Vui lòng chọn nhà khác.</small>}
        </div>
        <div className="form-grid invoice-dates">
          <Field label="Kỳ thu"><input type="month" name="month" required value={month}
            onChange={e => { setMonth(e.target.value); setReadings({}); }} /></Field>
          <Field label="Hạn thanh toán"><input type="date" name="due" required defaultValue={day(5)} /></Field>
        </div>
        {preview && <Field label="Người thanh toán">
          <select value={payer?.id || ''} required onChange={e => setPayerId(e.target.value)}>
            {preview.payers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>}
      </section>
      <section className="invoice-charges">
        <div className="invoice-charge-heading">
          <h3>Các khoản thu</h3>
          {current && <Button variant="small" icon="refresh-cw" onClick={() => setReload(v => v + 1)}>Tải lại</Button>}
        </div>
        {!contractId ? <p className="invoice-hint">Chọn nhà trọ và phòng để xem tiền thuê và các dịch vụ theo hợp đồng.</p>
          : !period ? <p className="invoice-hint">Chọn kỳ thu để xem các khoản cần thanh toán.</p>
          : !current && <p role="status">Đang tải các khoản thu…</p>}
        {current?.error && <p className="form-error" role="alert">{current.error}</p>}
        {preview && <>
          <div className="invoice-rent"><strong>Tiền phòng</strong><strong>{money(preview.rentAmount)}</strong></div>
          {preview.services.map((service, index) => <InvoiceService key={service.roomServiceId}
            service={service} line={serviceLines[index]} values={readings[service.roomServiceId] || {}}
            changeReading={changeReading} />)}
          <InvoiceManualItems items={extras} setItems={setExtras} />
        </>}
      </section>
    </div>
  </Editor>;
}

function SavedInvoiceEditor({ invoice }) {
  const { data, dialog, me, room, saveResult, upsert } = useApp();
  const contract = data.contracts.find(c => c.id === invoice.contractId && c.ownerId === me && c.status === 'ACTIVE');
  const [items, setItems] = useState(() => invoice.items.map(item => {
    if (item.calculationMethod !== 'METERED') return item;
    const previousReading = displayReading(item.inheritedReading ?? item.previousReading);
    const currentReading = displayReading(item.currentReading);
    return { ...item, previousReading, currentReading, quantity: Number(currentReading) - Number(previousReading) };
  }));
  if (!contract) return <Unavailable title="Sửa hóa đơn">Cần có hợp đồng đang hiệu lực.</Unavailable>;

  const save = values => {
    if (items.some(i => i.calculationMethod === 'METERED' &&
      (!validReading(i.previousReading) || !validReading(i.currentReading) || Number(i.currentReading) < Number(i.previousReading)))) {
      throw new Error('Nhập đủ chỉ số nguyên không âm. Chỉ số cuối phải từ chỉ số đầu trở lên.');
    }
    if (!items.length || items.some(i => !i.name.trim() || i.quantity < 0 || i.price < 0)) {
      throw new Error('Kiểm tra các khoản thu của hóa đơn.');
    }
    if (dialog.replacement) {
      return saveResult('invoices', () => send(`/invoices/${invoice.id}/replacements`, {
        dueDate: values.due,
        items: items.map(item => ({ ...item, unitPrice: item.price })),
      }), invoice);
    }
    return upsert('invoices', { ...invoice, ...values, items });
  };

  return <Editor title={dialog.replacement ? 'Tạo hóa đơn thay thế' : 'Sửa hóa đơn nháp'} initial={invoice}
    fields={[text('due', 'Hạn thanh toán', { type: 'date' })]} onSubmit={save} submitLabel="Lưu hóa đơn nháp"
    beforeFields={<p>{contract.number} · Phòng {room(contract.roomId)?.code} · Kỳ {dateLabel(invoice.period).slice(3)}</p>}>
    <h3 className="small-title">Các khoản thu</h3>
    <InvoiceManualItems items={items} setItems={setItems} />
    <div className="total-line"><span>Tổng cộng</span><strong>{money(totalInvoice({ items }))}</strong></div>
  </Editor>;
}

function InvoiceDetail() {
  const { data, dialog: d, role, room, openDialog } = useApp(), i = data.invoices.find(i => i.id === d.id);
  if (!i) return <Unavailable title="Hóa đơn">Không tìm thấy hóa đơn.</Unavailable>;
  return <Frame title={`Hóa đơn ${i.code}`}><div className="invoice-detail"><div><span>Phòng</span><strong>{room(i.roomId)?.code}</strong></div><div><span>Người thanh toán</span><strong>{i.payerName}</strong></div><div><span>Kỳ thu</span><strong>{dateLabel(i.period)}</strong></div><div><span>Hạn thanh toán</span><strong>{dateLabel(i.due)}</strong></div></div><Badge status={i.status} /><Table rows={i.items} columns={[{ label: 'Khoản thu', render: x => <>{x.name}{x.calculationMethod === 'METERED' && <small className="cell-sub">{displayReading(x.previousReading)} → {displayReading(x.currentReading)} {x.unit}</small>}</> }, { label: 'Số lượng', key: 'quantity' }, { label: 'Đơn giá', render: x => money(x.price) }, { label: 'Thành tiền', render: x => money(x.amount) }]} /><div className="total-line"><span>Tổng thanh toán</span><strong>{money(i.total)}</strong></div>{role === 'landlord' && <div className="form-actions">{i.status === 'DRAFT' && <><Button onClick={() => openDialog('invoice', { id: i.id })}>Sửa hóa đơn</Button><Button onClick={() => openDialog('decision', { collection: 'invoices', id: i.id, status: 'UNPAID', title: 'Phát hành hóa đơn' })}>Phát hành</Button></>}{['UNPAID', 'OVERDUE'].includes(i.status) && <><Button onClick={() => openDialog('decision', { collection: 'invoices', id: i.id, status: 'CANCELLED', reason: true, title: 'Hủy hóa đơn' })}>Hủy hóa đơn</Button><Button onClick={() => openDialog('decision', { collection: 'invoices', id: i.id, status: 'PAID', title: 'Xác nhận đã thu tiền' })}>Xác nhận thu tiền</Button></>}{i.status === 'CANCELLED' && <Button onClick={() => openDialog('invoice', { id: i.id, replacement: true })}>Tạo hóa đơn thay thế</Button>}</div>}</Frame>;
}
function VerificationDetail() {
  const { data, dialog: d, openDialog, run, decide, closeDialog } = useApp();
  const v = d.kind === 'house' ? data.houseVerifications.find(x => x.id === d.id) : data.verifications.find(x => x.id === d.id);
  const [detail, setDetail] = useState(v), [error, setError] = useState(''), [opened, setOpened] = useState([]), [checked, setChecked] = useState(false);
  useEffect(() => { if (!v) return; let active = true; const path = d.kind === 'house' ? `/admin/house-verifications/${v.id}` : `/admin/${v.kind === 'landlord' ? 'landlord' : 'identity'}-verifications/${v.apiId}`; request(path).then(x => { if (active) setDetail({ ...v, ...x }); }).catch(e => { if (active) setError(e.message); }); return () => { active = false; }; }, [d.id]);
  if (!detail) return <Unavailable title="Hồ sơ xác minh">Không tìm thấy hồ sơ.</Unavailable>;
  const documents = detail.documents?.length ? detail.documents.map(f => f.fileId) : [detail.identityFileId].filter(Boolean);
  return <Frame title="Chi tiết hồ sơ xác minh"><Badge status={detail.status} /><p>Hồ sơ #{v.apiId || v.id}</p><p>{detail.scopeDescription || displayFieldValue('type', detail.type)}</p>{documents.map(fileId => <Button key={fileId} onClick={() => run(async () => { await openFile(fileId); setOpened(values => [...values, fileId]); }, '')}>Xem minh chứng #{fileId}</Button>)}{v.status === 'PENDING' && <><label className="checkbox-row"><input type="checkbox" checked={checked} onChange={e => setChecked(e.target.checked)} /><span>Tôi đã xem và đối chiếu đầy đủ minh chứng.</span></label><Button variant="primary" disabled={!checked || !documents.length || documents.some(fid => !opened.includes(fid))} onClick={() => run(async () => { await decide(d.kind === 'house' ? 'houseVerifications' : 'verifications', d.id, { status: 'APPROVED', evidenceChecked: true }); closeDialog(); })}>Phê duyệt hồ sơ</Button></>}{error && <p role="alert">{error}</p>}{v.status === 'PENDING' && <Button onClick={() => openDialog('decision', { collection: d.kind === 'house' ? 'houseVerifications' : 'verifications', id: d.id, status: 'REJECTED', title: 'Từ chối hồ sơ', reason: true })}>Từ chối có lý do</Button>}{d.kind === 'house' && v.status === 'APPROVED' && <Button onClick={() => openDialog('decision', { collection: 'houseVerifications', id: d.id, status: 'REVOKED', title: 'Thu hồi quyền cho thuê', reason: true })}>Thu hồi xác minh</Button>}</Frame>;
}

function IdentityEditor() {
  const { data, me, execute, run } = useApp();
  return <Editor title="Nộp hồ sơ xác minh" fields={[select('kind', 'Loại hồ sơ', [['identity', 'Danh tính người thuê'], ['landlord', 'Đăng ký vai trò chủ trọ']]), text('identityNumber', 'Số căn cước', { maxLength: 30 })]} onSubmit={async (values, form) => {
    await execute(async () => { const identityFileId = await uploadFile(form.elements.identityFile.files[0], 'IDENTITY');return send(`/me/${values.kind}-verifications`, { identityNumber: values.identityNumber, identityFileId }); });
  }} submitLabel="Nộp hồ sơ"><Field label="Ảnh hoặc PDF căn cước"><input name="identityFile" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" required /></Field>{data.verifications.filter(v => v.userId === me).map(v => <div key={v.id}>{v.type} #{v.apiId} <Badge status={v.status} />{v.status === 'PENDING' && <Button onClick={() => run(() => execute(() => send(`/me/${v.kind === 'landlord' ? 'landlord' : 'identity'}-verifications/${v.apiId}/withdraw`)))}>Rút hồ sơ</Button>}</div>)}</Editor>;
}
function HouseProofEditor() {
  const { dialog, data, execute, run } = useApp();const [right, setRight] = useState('OWNER');
  const types = right === 'OWNER' ? [['OWNER_PROOF', 'Giấy tờ sở hữu']] : right === 'AUTHORIZED' ? [['OWNER_PROOF', 'Giấy tờ sở hữu'], ['AUTHORIZATION', 'Văn bản ủy quyền']] : [['LEASE_AGREEMENT', 'Hợp đồng thuê'], ['SUBLET_CONSENT', 'Đồng ý cho thuê lại']];
  return <Editor title="Nộp quyền cho thuê nhà" fields={[text('scopeDescription', 'Phạm vi được phép cho thuê', { type: 'textarea', full: true }), text('validFrom', 'Có hiệu lực từ', { type: 'date', defaultValue: day() }), text('validUntil', 'Hết hiệu lực', { type: 'date', required: right !== 'OWNER' })]} onSubmit={(values, form) => execute(async () => {
    const documents = [];for (const [documentType] of types) { const file = form.elements[documentType].files[0];if (file.size > 5242880) throw new Error('Mỗi minh chứng nhà tối đa 5 MB.');documents.push({ fileId: await uploadFile(file, 'LANDLORD_PROOF'), documentType }); }
    return send(`/houses/${dialog.houseId}/verifications`, { ...values, validUntil: values.validUntil || null, rightType: right, documents });
  })}><Field label="Quyền đối với nhà"><select value={right} onChange={e => setRight(e.target.value)}><option value="OWNER">Chủ sở hữu</option><option value="AUTHORIZED">Được ủy quyền</option><option value="SUBLESSOR">Cho thuê lại</option></select></Field>{types.map(([type, label]) => <Field key={type} label={label}><input required name={type} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" /></Field>)}{data.houseVerifications.filter(v => v.houseId === dialog.houseId).map(v => <div key={v.id}><Badge status={v.status} />{v.status === 'PENDING' && <Button onClick={() => run(() => execute(() => send(`/houses/${dialog.houseId}/verifications/${v.id}/withdraw`)))}>Rút hồ sơ</Button>}</div>)}</Editor>;
}
function PaperImportEditor() {
  const { data, me, execute } = useApp();const rooms = ownRooms(data, me);
  const [members, setMembers] = useState([{ fullName: '', tenantId: '', representative: true, moveInDate: '' }]);
  const [roomId, setRoomId] = useState(rooms[0]?.id || '');
  const [terms, setTerms] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!roomId) return;
    let active = true;
    setTerms(null);
    setError('');
    allPages(`/rooms/${roomId}/service-settings`).then(result => {
      if (!active) return;
      const rows = paperTerms(roomId, list(result), data.services);
      if (!rows) throw new Error('Không tìm thấy thông tin dịch vụ của phòng.');
      setTerms(rows);
    }).catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [roomId, data.services]);
  const editTerm = (id, patch) => setTerms(rows => rows.map(row => row.roomServiceId === id ? { ...row, ...patch } : row));
  return <Editor title="Nhập hợp đồng giấy đã ký" submitDisabled={!terms || !roomId}
    beforeFields={<Field label="Phòng"><select value={roomId} required onChange={e => setRoomId(e.target.value)}>
      {rooms.map(r => <option key={r.id} value={r.id}>{r.code}</option>)}
    </select></Field>}
    fields={[text('contractNumber', 'Số hợp đồng'), text('startDate', 'Ngày bắt đầu', { type: 'date' }), text('endDate', 'Ngày kết thúc', { type: 'date' }), number('rentAmount', 'Tiền thuê'), number('depositAmount', 'Tiền cọc'), text('content', 'Nội dung đã ký', { type: 'textarea', full: true })]} onSubmit={(values, form) => execute(async () => {
    const serviceTerms = terms.filter(s => s.included).map(({ included, ...term }) => term);
    const paperDocumentFileId = await uploadFile(form.elements.paperFile.files[0], 'CONTRACT');
    return send('/contract-imports', { ...values, roomId, serviceTerms, paperDocumentFileId, members: members.map(m => ({ ...m, tenantId: m.tenantId || null, moveInDate: m.moveInDate || undefined })) });
  })}>
    <h3 className="small-title">Dịch vụ ghi trên hợp đồng giấy</h3>
    <p className="muted">Đối chiếu từng dịch vụ và đơn giá với bản đã ký trước khi lưu.</p>
    {error && <p role="alert">{error}</p>}
    {terms?.length === 0 && <p>Phòng chưa có dịch vụ. Hãy cấu hình dịch vụ trước nếu hợp đồng có thu phí.</p>}
    {terms?.map(t => <div className="form-grid" key={t.roomServiceId}>
      <label><input type="checkbox" checked={t.included} onChange={e => editTerm(t.roomServiceId, { included: e.target.checked })} /> {t.name}</label>
      {t.included && <>
        <Field label="Đơn giá (đ)"><input type="number" min="0" step="0.01" required value={t.unitPrice} onChange={e => editTerm(t.roomServiceId, { unitPrice: e.target.value })} /></Field>
        <Field label="Tên trên hợp đồng"><input required maxLength={100} value={t.name} onChange={e => editTerm(t.roomServiceId, { name: e.target.value })} /></Field>
        <Field label="Đơn vị"><input required maxLength={30} value={t.unit} onChange={e => editTerm(t.roomServiceId, { unit: e.target.value })} /></Field>
        <Field label="Cách tính"><select value={t.calculationMethod} onChange={e => editTerm(t.roomServiceId, { calculationMethod: e.target.value })}>
          <option value="METERED">Theo chỉ số</option><option value="PER_PERSON">Theo người</option><option value="PER_ROOM">Theo phòng</option>
        </select></Field>
      </>}
    </div>)}
    <Field label="Bản chụp hợp đồng đã ký"><input required type="file" name="paperFile" accept="application/pdf,image/jpeg,image/png,image/webp" /></Field>{members.map((member, index) => <div className="form-grid" key={index}>{[['fullName', 'Họ tên'], ['tenantId', 'Mã tài khoản (đại diện bắt buộc)'], ['moveInDate', 'Ngày thực tế vào ở (nếu đã đến)']].map(([key, label]) => <Field key={key} label={label}><input required={key === 'fullName' || key === 'tenantId' && index === 0} type={key === 'moveInDate' ? 'date' : 'text'} inputMode={key === 'tenantId' ? 'numeric' : undefined} data-input-kind={key === 'tenantId' ? 'id' : undefined} value={member[key]} onChange={e => setMembers(rows => rows.map((row, i) => i === index ? { ...row, [key]: e.target.value } : row))} /></Field>)}</div>)}<Button onClick={() => setMembers(rows => [...rows, { fullName: '', tenantId: '', moveInDate: '', representative: false }])}>Thêm thành viên</Button></Editor>;
}
