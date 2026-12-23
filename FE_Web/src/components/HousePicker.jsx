import { useRef, useState } from 'react';
import { searchResidentHouses } from '../../../shared/api/residents.ts';
import { Icon } from './ui';

export default function HousePicker({ houses, house, select, prefix = 'resident' }) {
  const inputId = prefix + 's-house';
  const listId = prefix + '-houses';
  const optionId = index => prefix + '-house-' + index;
  const input = useRef(null);
  const [query, setQuery] = useState(null);
  const [active, setActive] = useState(-1);
  const open = query !== null;
  const matches = open ? searchResidentHouses(houses, query) : [];
  const current = [house.name, house.address].filter(Boolean).join(' · ');

  function choose(item) {
    select(item.id);
    input.current.blur();
  }

  function handleKey(event) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      input.current.blur();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const item = matches[active] ?? (query?.trim() ? matches[0] : house);
      if (item) choose(item);
    } else if (matches.length && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      const next = event.key === 'ArrowDown' ? (active + 1) % matches.length
        : active <= 0 ? matches.length - 1 : active - 1;
      setActive(next);
      document.getElementById(optionId(next))?.scrollIntoView({ block: 'nearest' });
    }
  }

  return <div className="resident-house">
    <label htmlFor={inputId}><Icon name={open ? 'search' : 'building-2'} /> Nhà trọ</label>
    <input id={inputId} ref={input} role="combobox" autoComplete="off"
      aria-expanded={open} aria-autocomplete="list" aria-controls={open ? listId : undefined}
      aria-activedescendant={matches[active] ? optionId(active) : undefined}
      placeholder="Tìm theo tên hoặc địa chỉ" value={query ?? current} title={current}
      onFocus={() => setQuery('')} onBlur={() => { setQuery(null); setActive(-1); }}
      onChange={e => { setQuery(e.target.value); setActive(-1); }} onKeyDown={handleKey} />
    <button type="button" tabIndex={-1} aria-label={open ? 'Đóng danh sách nhà' : 'Chọn nhà trọ'}
      onMouseDown={e => e.preventDefault()} onClick={() => open ? input.current.blur() : input.current.focus()}>
      <Icon name="chevron-down" />
    </button>
    {open && <div className="resident-house-options" id={listId} role="listbox" aria-label="Nhà trọ"
      onMouseDown={e => e.preventDefault()}>
      {matches.map((item, i) => <div key={item.id} id={optionId(i)} role="option"
        aria-selected={item.id === house.id} className={active === i ? 'highlighted' : ''}
        onClick={() => choose(item)}>
        <strong>{item.name}</strong>
        {item.pending?.length > 0 && <span>{item.pending.length} cần xử lý</span>}
        {item.address && <small>{item.address}</small>}
      </div>)}
      {!matches.length && <div role="status">Không tìm thấy nhà trọ phù hợp.</div>}
    </div>}
  </div>;
}
