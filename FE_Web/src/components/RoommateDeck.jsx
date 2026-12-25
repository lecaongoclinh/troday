import { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { send } from '../data/api';
import { Badge, Button, Empty, Icon } from './ui';
import { roommateCardData, roommateFlip, roommateSwipeBody, roommateSwipeGuide, roommateSwipeMessage, swipeAxis, swipeDecision, swipeThreshold } from '../../../shared/api/roommate-profile.ts';

const housingLabel = { NO_ACCOMMODATION: 'Đang tìm chỗ ở', IN_SYSTEM: 'Có phòng trên trọDay', EXTERNAL: 'Có chỗ ở ngoài trọDay' };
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
    <p><Icon name="refresh-cw" />{roommateSwipeGuide.flip}</p>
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
  const card = roommateCardData(p);
  const [back, setBack] = useState(false);
  const panel = useRef(null);
  const turning = useRef(false);

  async function flip() {
    if (turning.current) return;
    const node = panel.current;
    if (!node.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setBack(!back);
      return;
    }
    const turn = degrees => `perspective(1050px) rotateY(${degrees}deg)`;
    const edge = back ? -90 : 90;
    turning.current = true;
    try {
      await node.animate({ transform: [turn(0), turn(edge)] }, { duration: 150, easing: 'ease-in' }).finished;
      if (!node.isConnected) return;
      setBack(!back);
      await node.animate({ transform: [turn(-edge), turn(0)] }, { duration: 170, easing: 'ease-out' }).finished;
    } catch (error) {
      if (error.name !== 'AbortError') throw error;
    } finally {
      turning.current = false;
    }
  }

  return <div className="roommate-panel" ref={panel}>
    <div className="roommate-face" role="button" tabIndex={0} aria-pressed={back}
      onClick={flip} onKeyDown={event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          if (!event.repeat) flip();
        }
      }}>
      <header className="roommate-card-top">
        <span className="roommate-initials" aria-hidden="true">{card.initials}</span>
        <Badge tone="green">{card.housing}</Badge>
      </header>
      <h2>{card.name}</h2>
      {back ? <>
        <div className="roommate-fact"><span>{roommateFlip.gender}</span><strong>{card.gender}</strong></div>
        <h3>{roommateFlip.habits}</h3>
        {card.habits.length ? card.habits.map(habit =>
          <div key={habit.code} className="roommate-fact"><span>{habit.label}</span><strong>{habit.value}</strong></div>
        ) : <p className="muted">{roommateFlip.empty}</p>}
      </> : <>
        <p><Icon name="map-pin" />{card.location}</p>
        <div className="roommate-budget"><small>{roommateFlip.budget}</small><strong>{card.budget}</strong></div>
        <p><Icon name="calendar-days" />Có thể ở ghép từ {card.available}</p>
      </>}
      <div className="roommate-flip-hint"><Icon name="refresh-cw" />{back ? roommateFlip.back : roommateFlip.front}</div>
    </div>
    {(back || p.liked || existing) && <div className="roommate-contact">
      {existing
        ? <Button onClick={() => navigate('roommates', existing.senderId === me ? 'outgoing' : 'incoming')}>Xem lời mời</Button>
        : <Button onClick={() => openDialog('roommate-person', { id: p.id })}>Gửi lời mời kết nối</Button>}
    </div>}
  </div>;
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
  const moved = useRef(false);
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
      const submission = execute(() => send(`/roommate-matches/${profile.id}/feedback`,
        roommateSwipeBody(suitable, profile.feedbackRevision), 'PUT'), {
        key: 'vote:' + profile.id, refresh: suitable ? 'invites' : false,
        update(prev) {
          const profiles = { ...prev.roommateProfiles };
          if (profiles[profile.id]?.feedbackRevision !== profile.feedbackRevision) return prev;
          if (suitable) profiles[profile.id] = { ...profiles[profile.id], liked: true };
          else delete profiles[profile.id];
          return { ...prev, roommateProfiles: profiles };
        },
      }).then(result => ({ result }), error => ({ error }));
      await animation;
      setDismissed(reviewed => new Set([...reviewed, profile.feedbackRevision]));
      setNextRevision(available.find(candidate => candidate.feedbackRevision !== profile.feedbackRevision)?.feedbackRevision ?? null);
      pending.current = false;
      setOffset(0);
      setSaving(null);
      const { result, error } = await submission;
      if (error) throw error;
      if (suitable) notify(roommateSwipeMessage(result));
    } catch (error) {
      setDismissed(reviewed => {
        const next = new Set(reviewed);
        next.delete(profile.feedbackRevision);
        return next;
      });
      setNextRevision(profile.feedbackRevision);
      setError(error.message);
      notify(error.message);
    }
  }

  function startDrag(event) {
    moved.current = false;
    if (pending.current || drag.current || !profile.feedbackRevision || event.button !== 0
      || event.target.closest('button, a')) return;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  function moveDrag(event) {
    const start = drag.current;
    if (start?.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    if (Math.hypot(dx, event.clientY - start.y) > 10) moved.current = true;
    if (!start.horizontal) {
      const axis = swipeAxis(dx, event.clientY - start.y);
      if (axis === 'vertical') clearDrag();
      if (axis !== 'horizontal') return;
      if (event.isTrusted) event.currentTarget.setPointerCapture(event.pointerId);
      start.horizontal = true;
      setDragging(true);
    }
    setOffset(dx);
  }

  function endDrag(event) {
    const start = drag.current;
    if (start?.id !== event.pointerId) return;
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) moved.current = true;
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
          onClickCapture={event => {
            if (pending.current || (moved.current && event.detail > 0)) event.stopPropagation();
          }}
          onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag}
          onPointerLeave={cancelDrag} onPointerCancel={cancelDrag} onLostPointerCapture={cancelDrag}>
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
