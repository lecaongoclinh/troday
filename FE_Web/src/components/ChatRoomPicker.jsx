import { useEffect, useRef, useState } from 'react';
import { asset } from '../data/selectors';
import { Icon } from './ui';

function RoomSummary({ item }) {
  return <>
    <span className="chat-room-thumb">
      {item.photo ? <img src={asset(item.photo)} alt="" /> : <Icon name={item.roommate ? 'users' : 'building-2'} />}
    </span>
    <span className="chat-room-copy">
      <span className="chat-room-name">
        <strong>{item.name}</strong>
        {item.code && <span>Phòng {item.code}</span>}
      </span>
      {item.address && <small title={item.address}>{item.address}</small>}
    </span>
  </>;
}

export default function ChatRoomPicker({ items, currentId, onSelect, disabled }) {
  const root = useRef(null);
  const trigger = useRef(null);
  const [open, setOpen] = useState(false);
  const current = items.find(item => item.id === currentId);
  const multiple = items.length > 1;

  useEffect(() => {
    if (!open) return;
    const container = root.current;
    const selected = container.querySelector('[aria-selected="true"]');
    selected?.focus({ preventScroll: true });
    selected?.scrollIntoView({ block: 'nearest' });
    const dismiss = event => {
      if (!container.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [open]);

  if (!current || (!multiple && current.roommate)) return null;
  if (!multiple) return <div className="chat-room-current" aria-label="Phòng đang trao đổi">
    <RoomSummary item={current} />
  </div>;

  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  function handleKey(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (!['Home', 'End', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const options = [...event.currentTarget.querySelectorAll('[role="option"]')];
    const index = options.indexOf(document.activeElement);
    const step = event.key === 'ArrowDown' ? 1 : -1;
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1
      : (index + step + options.length) % options.length;
    options[next].focus({ preventScroll: true });
    options[next].scrollIntoView({ block: 'nearest' });
  }

  return <div className="chat-room-picker" ref={root}>
    <button type="button" id="chat-room-context" className="chat-room-current" ref={trigger}
      disabled={disabled} aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? 'chat-room-options' : undefined}
      onClick={() => setOpen(!open)}
      onKeyDown={e => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); }
        if (e.key === 'Escape') close();
      }}>
      <RoomSummary item={current} />
      <span className="chat-room-switch"><span>Đổi phòng</span><Icon name="chevron-down" /></span>
    </button>
    {open && <div className="chat-room-menu">
      <div className="chat-room-caption">Phòng đã trao đổi <span>{items.length}</span></div>
      <div id="chat-room-options" role="listbox" aria-label="Chọn phòng trao đổi" onKeyDown={handleKey}>
        {items.map(item => <button type="button" key={item.id} role="option" tabIndex={-1}
          aria-selected={currentId === item.id} disabled={disabled}
          onClick={() => { close(); if (item.id !== currentId) onSelect(item.id); }}>
          <RoomSummary item={item} />
          {currentId === item.id && <Icon name="check" />}
        </button>)}
      </div>
    </div>}
  </div>;
}
