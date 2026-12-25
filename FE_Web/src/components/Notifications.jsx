import { useEffect, useRef, useState } from 'react';
import { dateTime } from '../../../shared/api/format.ts';
import { useApp } from '../context/AppContext';
import { loadNotifications, patchRecord, send } from '../data/api';
import { NAV } from '../data/navigation';
import { Button, Empty, Icon } from './ui';

const destinations = {
  CONVERSATION: 'chats', CONTRACT: 'contracts', OCCUPANT_JOIN_REQUEST: 'contracts',
  INVOICE: 'invoices', VIEWING: 'viewings', ROOM_VIEWING: 'viewings',
};

function NotificationCard({ item, role, busy, onOpen }) {
  const preview = item.messagePreview;
  const title = typeof preview?.senderName === 'string' && preview.senderName.trim()
    ? preview.senderName : item.title?.trim() || 'Thông báo';
  const content = typeof preview?.content === 'string' ? preview.content : item.content;
  const destination = item.resourceId && NAV[role].find(([view]) => view === destinations[item.resourceType]);
  const chat = destination?.[0] === 'chats';
  const canRead = !item.read && item.id;
  const row = <>
    <span className="notification-icon"><Icon name={item.type === 'NEW_MESSAGE' ? 'message-circle' : 'bell'} /></span>
    <span className="notification-copy">
      <strong>{title}</strong>
      {content && content !== title && <span className={chat ? 'message-preview' : undefined}>{content}</span>}
      {item.createdAt && <time dateTime={item.createdAt}>{dateTime(item.createdAt)}</time>}
    </span>
    {!item.read && <span className="notification-unread-dot"><span className="sr-only">Chưa đọc</span></span>}
    {chat && <Icon name="chevron-right" className="notification-chevron" />}
  </>;

  return <li className={`notification-item${item.read ? '' : ' unread'}`}>
    {chat || canRead
      ? <button type="button" className="notification-body" disabled={busy}
          aria-description={chat ? 'Mở cuộc trò chuyện' : 'Đánh dấu đã đọc'}
          onClick={() => onOpen(item, chat ? 'chats' : null)}>
          {row}
        </button>
      : <div className="notification-body">{row}</div>}
    {destination && !chat && <button type="button" className="notification-link" disabled={busy}
      aria-label={`Mở ${destination[1]} · ${title}`} title={`Mở ${destination[1]}`}
      onClick={() => onOpen(item, destination[0])}>
      <Icon name="chevron-right" />
    </button>}
  </li>;
}

export default function Notifications() {
  const { data, role, isPending, navigate, execute } = useApp();
  const [error, setError] = useState('');
  const [items, setItems] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [retry, setRetry] = useState(0);
  const list = useRef(null);
  const pending = useRef(new Set());
  // Reconcile only the open notification list, without replacing unrelated page data.
  useEffect(() => {
    const controller = new AbortController();
    setLoadError(null);
    loadNotifications(controller.signal).then(rows => {
      if (!controller.signal.aborted && !pending.current.size) setItems(rows);
    }).catch(err => {
      if (!controller.signal.aborted) setLoadError(err);
    });
    return () => controller.abort();
  }, [data.notifications, retry]);

  async function markRead(item, view) {
    const key = item?.id ?? 'all';
    if (pending.current.has(key) || pending.current.has('all') || (!item && pending.current.size)) return;
    if (item?.read) return navigate(view, item.resourceType === 'OCCUPANT_JOIN_REQUEST' ? null : item.resourceId);
    pending.current.add(key);
    const ids = new Set(items.filter(row => !row.read && (!item || item.id === row.id)).map(row => row.id));
    const mark = read => setItems(rows => rows.map(row => ids.has(row.id) ? { ...row, read } : row));
    const changeCount = delta => prev => ({ ...prev, notificationsUnread: Math.max(0, (prev.notificationsUnread ?? 0) + delta) });
    setError('');
    try {
      await execute(() => {
        mark(true);
        return item ? patchRecord('notifications', item, { read: true }) : send('/me/notifications/read-all');
      }, {
        key: item ? 'notice:' + item.id : 'notice:all', refresh: false,
        optimistic: changeCount(-ids.size), rollback: changeCount(ids.size),
      });
      if (view && list.current) navigate(view, item.resourceType === 'OCCUPANT_JOIN_REQUEST' ? null : item.resourceId);
    } catch (e) {
      mark(false);
      setError(e.message || 'Chưa đánh dấu được thông báo đã đọc.');
    } finally {
      pending.current.delete(key);
      if (!view && item && !pending.current.size) setRetry(n => n + 1);
    }
  }

  if (loadError) return <Empty icon="bell" title="Chưa tải được thông báo"
    action={<Button onClick={() => setRetry(n => n + 1)}>Thử lại</Button>}>{loadError.message}</Empty>;
  if (!items) return <p role="status">Đang tải thông báo…</p>;
  if (!items.length) return <Empty icon="bell" title="Chưa có thông báo">Các cập nhật mới sẽ xuất hiện tại đây.</Empty>;
  const unread = items.filter(item => !item.read).length;
  return <>
    <div className="notification-tools">
      <span role="status">{unread ? `${unread} thông báo chưa đọc` : 'Đã đọc tất cả thông báo'}</span>
      {unread > 0 && <Button variant="text-button" icon="check" disabled={items.some(item => isPending('notice:' + item.id))} onClick={() => markRead()}>Đọc tất cả</Button>}
    </div>
    {error && <div className="notification-error" role="alert">{error}</div>}
    <ul ref={list} className="notification-list" aria-label="Danh sách thông báo">
      {items.map(item => <NotificationCard key={item.id} item={item} role={role} busy={isPending('notice:all') || isPending('notice:' + item.id)} onOpen={markRead} />)}
    </ul>
  </>;
}
