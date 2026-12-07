import { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { send } from '../data/api';
import { dateLabel, shortMoney } from '../data/selectors';
import { Badge, Button, Empty, Icon } from './ui';
import { lifestyleDisplay, lifestyleName, roommateSwipeBody, roommateSwipeGuide, roommateSwipeMessage, swipeAxis, swipeDecision, swipeThreshold } from '../../../shared/api/roommate-profile.ts';

const housingLabel = { NO_ACCOMMODATION: 'Đang tìm chỗ ở', IN_SYSTEM: 'Có phòng trên Trọday', EXTERNAL: 'Có chỗ ở ngoài Trọday' };
const guidesSeen = new Set();
const swipeExitDuration = 240;

export function RoommateSwipeGuide({ accountId }) {
  const dialog = useRef(null);
  const key = accountId ? `troday-roommate-guide-v1:${accountId}` : null;
  const [visible, setVisible] = useState(() => {
    if (!key || guidesSeen.has(key)) return false;
    try { return localStorage.getItem(key) !== 'seen'; }
    catch { return true; }
  });
  useEffect(() => {
    if (visible && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [visible]);

  function dismiss() {
    if (key) {
      guidesSeen.add(key);
      try { localStorage.setItem(key, 'seen'); }
      catch { /* Keep the in-memory acknowledgement. */ }
    }
    dialog.current?.close();
    setVisible(false);
  }

  if (!visible) return null;
  return <dialog ref={dialog} className="roommate-swipe-guide" aria-labelledby="roommate-guide-title"
    onCancel={event => { event.preventDefault(); dismiss(); }}>
    <h2 id="roommate-guide-title">{roommateSwipeGuide.title}</h2>
    <p><Icon name="arrow-left" />{roommateSwipeGuide.left}</p>
    <p><Icon name="arrow-right" />{roommateSwipeGuide.right}</p>
    <small>{roommateSwipeGuide.buttons}</small>
    <Button variant="primary" autoFocus onClick={dismiss}>{roommateSwipeGuide.dismiss}</Button>
  </dialog>;
}

export function RoommateCard({ profile: p }) {
  const { openDialog, data, me, navigate } = useApp();
  const existing = data.roommateInvites.find(invitation =>
    ((invitation.senderId === me && invitation.receiverId === p.tenantId)
      || (invitation.receiverId === me && invitation.senderId === p.tenantId))
      && ['PENDING', 'ACCEPTED'].includes(invitation.status));
  const initials = p.displayName?.trim().split(/\s+/).slice(-2).map(part => part[0]).join('');
  const budget = [p.budgetMin, p.budgetMax].filter(value => value != null).map(shortMoney);
  return <>
    <header className="roommate-card-top">
      <span className="roommate-initials" aria-hidden="true">{initials || <Icon name="user-round" />}</span>
      <Badge tone="green">{housingLabel[p.housingStatus] || 'Ở ghép'}</Badge>
    </header>
    <h2>{p.displayName || 'Người thuê'}</h2>
    {p.location && <p><Icon name="map-pin" /> {p.location}</p>}
    {budget.length > 0 && <div className="roommate-budget"><small>Ngân sách mỗi người/tháng</small><strong>{budget.join(' – ')}</strong></div>}
    {p.available && <p>Có thể ở ghép từ {dateLabel(p.available)}</p>}
    <div className="roommate-tags">{(p.lifestyles || []).map(habit =>
      <span key={habit.code}>{lifestyleName(habit.code, habit.label)} · {lifestyleDisplay(habit.value, habit.code)}</span>)}</div>
    {(p.explanations || []).map(reason => <p className="muted tiny" key={reason}>{reason}</p>)}
    {existing
      ? <Button onClick={() => navigate('roommates', existing.senderId === me ? 'outgoing' : 'incoming')}>Xem lời mời</Button>
      : <Button onClick={() => openDialog('roommate-person', { id: p.id })}>Gửi lời mời kết nối</Button>}
  </>;
}

export function RoommateDeck({ profiles, edit }) {
  const { execute, notify, data } = useApp();
  const [dismissed, setDismissed] = useState(new Set());
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(null);
  const [nextRevision, setNextRevision] = useState(null);
  const [error, setError] = useState('');
  const drag = useRef(null);
  const pending = useRef(false);
  const available = profiles.filter(candidate => !dismissed.has(candidate.feedbackRevision));
  const profile = saving?.profile ?? (available.find(candidate => candidate.feedbackRevision === nextRevision) || available[0]);

  function clearDrag() {
    drag.current = null;
    setDragging(false);
    setOffset(0);
  }

  async function vote(suitable) {
    if (pending.current || !profile?.feedbackRevision) return;
    pending.current = true;
    drag.current = null;
    setDragging(false);
    setSaving({ profile, suitable, hasMore: available.length > 1 });
    setError('');
    try {
      const animation = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? null : new Promise(resolve => setTimeout(resolve, swipeExitDuration));
      const result = await execute(() => send(`/roommate-matches/${profile.id}/feedback`,
        roommateSwipeBody(suitable, profile.feedbackRevision), 'PUT'), { refreshInBackground: true });
      await animation;
      setDismissed(reviewed => new Set([...reviewed, profile.feedbackRevision]));
      setNextRevision(available.find(candidate => candidate.feedbackRevision !== profile.feedbackRevision)?.feedbackRevision ?? null);
      if (suitable) notify(roommateSwipeMessage(result));
    } catch (error) {
      setError(error.message);
    } finally {
      pending.current = false;
      setOffset(0);
      setSaving(null);
    }
  }

  function startDrag(event) {
    if (pending.current || drag.current || !profile.feedbackRevision || event.button !== 0
      || event.target.closest('button, a')) return;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    if (event.isTrusted) event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event) {
    const start = drag.current;
    if (start?.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    if (!start.horizontal) {
      const axis = swipeAxis(dx, event.clientY - start.y);
      if (axis === 'vertical') clearDrag();
      if (axis !== 'horizontal') return;
      start.horizontal = true;
      setDragging(true);
    }
    setOffset(dx);
  }

  function endDrag(event) {
    const start = drag.current;
    if (start?.id !== event.pointerId) return;
    const decision = swipeDecision(event.clientX - start.x, event.clientY - start.y);
    if (decision === undefined) clearDrag();
    else void vote(decision);
  }

  function cancelDrag(event) {
    if (drag.current?.id === event.pointerId) clearDrag();
  }

  if (!profile) return <Empty title={!data.roommateProfile ? 'Tạo hồ sơ để nhận gợi ý' : 'Bạn đã xem hết gợi ý hiện tại'}>
    {!data.roommateProfile ? <Button variant="primary" onClick={edit}>Tạo hồ sơ ở ghép</Button>
      : <Button onClick={edit}>Cập nhật hồ sơ</Button>}
  </Empty>;
  const exitDirection = saving ? (saving.suitable ? 1 : -1) : 0;
  const angle = Math.max(-14, Math.min(14, offset / 9));
  const progress = saving ? 1 : Math.min(1, Math.abs(offset) / swipeThreshold);
  const direction = exitDirection || Math.sign(offset);
  const hasMore = saving?.hasMore ?? available.length > 1;
  return <section className="roommate-deck" aria-label="Gợi ý bạn ở ghép">
    <div className={`roommate-swipe-stage${hasMore ? ' has-more' : ''}`}>
      <div className="roommate-swipe-entry" key={profile.feedbackRevision || profile.id}>
        <article className={`roommate-card roommate-swipe-card${dragging ? ' is-dragging' : ''}${saving ? ' is-leaving' : ''}`}
          style={{
            '--swipe-x': exitDirection ? `${exitDirection * 115}%` : `${offset}px`,
            '--swipe-angle': `${exitDirection ? exitDirection * 18 : angle}deg`,
            '--swipe-left': direction < 0 ? progress : 0,
            '--swipe-right': direction > 0 ? progress : 0,
            '--swipe-duration': `${swipeExitDuration}ms`,
          }}
          inert={Boolean(saving)}
          onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag}
          onPointerCancel={cancelDrag} onLostPointerCapture={cancelDrag}>
          <RoommateCard profile={profile} />
          <span className="roommate-swipe-label skip" aria-hidden="true"><Icon name="x" /> Bỏ qua</span>
          <span className="roommate-swipe-label invite" aria-hidden="true"><Icon name="heart" /> Gửi lời mời</span>
        </article>
      </div>
    </div>
    <div className="roommate-swipe-actions">
      <Button icon="x" disabled={!!saving || !profile.feedbackRevision} onClick={() => vote(false)}>Không phù hợp</Button>
      <Button variant="primary" icon="heart" disabled={!!saving || !profile.feedbackRevision} onClick={() => vote(true)}>Gửi lời mời</Button>
    </div>
    <p className="roommate-swipe-hint" role="status">
      {saving ? (saving.suitable ? 'Đang gửi lời mời…' : 'Đang lưu lựa chọn…') : '← Vuốt trái để bỏ qua · Vuốt phải để gửi lời mời →'}
    </p>
    {error && <p className="form-error" role="alert">{error}</p>}
  </section>;
}
