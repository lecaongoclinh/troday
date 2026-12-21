import { useId, useState } from 'react';
import { filterListingChoices } from '../../../shared/api/listing-rooms.ts';
import { Icon } from './ui';

export function SearchChoice({ label, placeholder, choices, selected, onSelect, disabled, searchOnly = false }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(-1);
  const inputSelection = searchOnly ? null : selected;
  const matches = filterListingChoices(choices, query);

  function close() {
    setOpen(false);
    setActive(-1);
    setQuery('');
  }
  function choose(item) {
    onSelect(item.id);
    close();
  }
  function handleKey(event) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      if (!matches.length) return;
      const next = event.key === 'ArrowDown' ? (active + 1) % matches.length
        : active <= 0 ? matches.length - 1 : active - 1;
      setActive(next);
      document.getElementById(`${id}-${next}`)?.scrollIntoView({ block: 'nearest' });
    } else if (open && event.key === 'Enter') {
      event.preventDefault();
      const item = matches[active] ?? inputSelection ?? matches[0];
      if (item) choose(item);
    } else if (open && event.key === 'Escape') {
      event.preventDefault();
      close();
    }
  }

  return <div className="field listing-choice">
    <label htmlFor={id} className={searchOnly ? 'sr-only' : undefined}>{label}</label>
    <div className="listing-search">
      <input id={id} role="combobox" aria-expanded={open} aria-autocomplete="list"
        aria-controls={open ? `${id}-options` : undefined}
        aria-activedescendant={open && matches[active] ? `${id}-${active}` : undefined}
        autoComplete="off" required={!searchOnly} disabled={disabled} placeholder={placeholder}
        value={inputSelection?.label ?? query}
        onFocus={event => { event.target.select(); setOpen(true); }}
        onClick={event => { if (inputSelection) event.target.select(); setOpen(true); }}
        onBlur={close} onKeyDown={handleKey}
        onChange={event => {
          if (inputSelection) onSelect('');
          setQuery(event.target.value);
          setOpen(true);
          setActive(-1);
        }} />
      <Icon name="chevron-down" width={16} height={16} />
      {open && <div className="listing-options" id={`${id}-options`} role="listbox" aria-label={label}>
        {matches.map((item, index) => <div key={item.id} id={`${id}-${index}`} role="option"
          aria-selected={selected?.id === item.id} className={index === active ? 'highlighted' : ''}
          onMouseDown={event => event.preventDefault()} onClick={() => choose(item)}>
          <strong>{item.label}</strong>
          {item.detail && <small>{item.detail}</small>}
        </div>)}
        {!matches.length && <div role="status">Không tìm thấy {label.toLowerCase()} phù hợp.</div>}
      </div>}
    </div>
  </div>;
}
