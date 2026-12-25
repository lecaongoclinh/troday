import { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { primaryEndpoint } from '../data/api';
import { Button, Icon } from './ui';

export function ListSearch({ busy = false, label = 'Tìm trong danh sách', placeholder, primary = false, clearable = false, onSearch }) {
  const { route, setListQuery, loading } = useApp();
  const applied = onSearch ? '' : route.listQuery?.q || '';
  const [query, setQuery] = useState(applied);
  useEffect(() => setQuery(applied), [route.view, applied]);

  function submit(event) {
    event.preventDefault();
    if (busy || loading) return;
    if (onSearch) onSearch(query.trim());
    else setListQuery({ q: query.trim(), page: 1 });
  }

  return <form role="search" aria-label={label} onSubmit={submit}>
    <input type={clearable ? 'search' : 'text'} aria-label={label} placeholder={placeholder || `${label}…`} value={query}
      onChange={event => {
        setQuery(event.target.value);
        if (clearable && !event.target.value) {
          if (onSearch) onSearch('');
          else if (applied) setListQuery({ q: '', page: 1 });
        }
      }} />
    <Button type="submit" variant={primary ? 'primary' : ''} icon={primary ? 'search' : undefined}
      disabled={busy || loading}>Tìm kiếm</Button>
  </form>;
}

function PageSize({ value, disabled, onChange }) {
  return <select aria-label="Số dòng mỗi trang" disabled={disabled} value={value}
    onChange={event => onChange(Number(event.target.value))}>
    {[10, 20, 50, 100].map(size => <option key={size}>{size}</option>)}
  </select>;
}

function pageNumbers(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, null, total];
  if (current >= total - 3) return [1, null, total - 4, total - 3, total - 2, total - 1, total];
  return [1, null, current - 1, current, current + 1, null, total];
}

export function TablePagination({ busy, ...props }) {
  const { data, route, loading, setListQuery } = useApp();
  const pagination = data.pagination;
  // Saved searches can select recommendations during loading, before the route has a semantic flag.
  const recommended = route.view === 'discover' && pagination?.endpoint === '/recommendations/rooms';
  if (!pagination || (!recommended && pagination.endpoint !== primaryEndpoint(route))) return null;
  return <Pagination {...props} pagination={pagination} loading={loading || busy} fixedSize={recommended}
    onChange={(page, pageSize) => setListQuery(recommended ? { page } : { page, pageSize })} />;
}

export function Pagination({ pagination, resultsRef, resource = 'tin đăng', unit = 'tin', loading, fixedSize, onChange }) {
  const { page, pageSize, totalPages, totalItems } = pagination;
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, totalItems);

  function goTo(next, size = pageSize) {
    if (loading || (next === page && size === pageSize)) return;
    onChange(next, size);
    if (resultsRef.current?.getBoundingClientRect().top < 0) {
      resultsRef.current.scrollIntoView({ block: 'start' });
    }
  }

  return <nav className="table-pagination" aria-label={`Phân trang ${resource}`}>
    <span className="page-range" role="status">
      {totalItems > 1 && <><strong>{first === last ? first : `${first}–${last}`}</strong> trong </>}
      <strong>{totalItems}</strong> {resource}
    </span>
    {!fixedSize && <label className="page-size">
      <span className="page-size-select">
        <PageSize value={pageSize} disabled={loading} onChange={size => goTo(1, size)} />
        <Icon name="chevron-down" />
      </span>
      {unit} / trang
    </label>}
    {totalPages > 0 && <div className="page-numbers">
      <button type="button" aria-label="Trang trước" title="Trang trước" disabled={loading || page <= 1}
        onClick={() => goTo(page - 1)}><Icon name="chevron-right" className="page-prev" /></button>
      {pageNumbers(page, totalPages).map((number, index) => number === null
        ? <span key={`gap-${index}`} aria-hidden="true">…</span>
        : <button type="button" key={number} aria-label={`Trang ${number}`}
            aria-current={number === page ? 'page' : undefined} disabled={loading}
            onClick={() => goTo(number)}>{number}</button>)}
      <button type="button" aria-label="Trang sau" title="Trang sau" disabled={loading || page >= totalPages}
        onClick={() => goTo(page + 1)}><Icon name="chevron-right" /></button>
    </div>}
  </nav>;
}

export function PagedTable({ resource, unit, searchLabel, filters, children }) {
  const resultsRef = useRef(null);
  return <div className="paged-results" ref={resultsRef}>
    <div className="results-toolbar">
      {filters}
      <ListSearch label={searchLabel} primary clearable />
    </div>
    <div className="results-table">
      {children}
      <TablePagination resultsRef={resultsRef} resource={resource} unit={unit} />
    </div>
  </div>;
}

export default function ListControls({ searchLabel = 'Tìm trong danh sách' }) {
  const { data, route, setListQuery, loading } = useApp();
  const page = data.pagination;
  if (!page || page.endpoint !== primaryEndpoint(route)) return null;
  return <section className="server-list-controls" aria-label="Tìm kiếm và phân trang">
    <ListSearch label={searchLabel} />
    <div className="list-paging">
      <span>{page.totalItems} kết quả · Trang {page.page} / {Math.max(1, page.totalPages)}</span>
      <label>Số dòng <PageSize value={page.pageSize} disabled={loading} onChange={pageSize => setListQuery({ pageSize, page: 1 })} /></label>
      <Button disabled={loading || page.page <= 1} onClick={() => setListQuery({ page: page.page - 1 })}>Trước</Button>
      <Button disabled={loading || page.page >= page.totalPages} onClick={() => setListQuery({ page: page.page + 1 })}>Sau</Button>
    </div>
  </section>;
}
