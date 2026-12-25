import paths from './icon-paths.json';
import { useApp } from '../context/AppContext';
import { displayFieldValue } from '../../../shared/api/labels.ts';

const extraPaths = {
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  'eye-off': '<path d="m3 3 18 18M9.5 5.3A11 11 0 0 1 12 5c6.5 0 10 7 10 7a19 19 0 0 1-3 4M6 7C3.5 9 2 12 2 12s3.5 7 10 7c1.9 0 3.5-.5 5-1.4M10 10a3 3 0 0 0 4 4"/>',
  'toggle-on': '<rect x="1" y="5" width="22" height="14" rx="7" fill="currentColor" stroke="none"/><circle cx="16" cy="12" r="5" fill="white" stroke="none"/>',
  'toggle-off': '<rect x="1" y="5" width="22" height="14" rx="7" fill="currentColor" stroke="none"/><circle cx="8" cy="12" r="5" fill="white" stroke="none"/>',
  'chevron-right': '<path d="m9 18 6-6-6-6"/>',
  lock: '<rect x="4" y="10" width="16" height="12" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3M12 15v2"/>',
  'arrow-up-right': '<path d="M7 17 17 7M7 7h10v10"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  pin: '<path d="m14 3 7 7-3 1-4 4v4l-9-9h4l4-4zM9.5 14.5 3 21"/>',
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',
  sparkles: '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5ZM20 2v4M18 4h4"/>',
};
export function Icon({ name, ...props }) {
  // Only bundled, trusted SVG paths are inserted here; application content uses JSX.
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} dangerouslySetInnerHTML={{ __html: extraPaths[name] || paths[name] || paths['building-2'] }} />;
}
export function Button({ children, icon, variant = '', className = '', ...props }) { return <button type="button" className={`button ${variant} ${className}`} {...props}>{icon && <Icon name={icon} />}{children}</button>; }
export function Avatar({ id }) { const { person } = useApp(); const p = person(id); return <span className={`avatar ${p.color || ''}`} aria-hidden="true">{p.initials}</span>; }
const STATUS_TONES = {
  AVAILABLE: 'green', RESERVED: 'yellow', OCCUPIED: 'blue', MAINTENANCE: 'red',
  APPROVED: 'green', PENDING_REVIEW: 'yellow', REJECTED: 'red', HIDDEN: 'gray',
  PENDING: 'yellow', DRAFT: 'gray', PENDING_CONFIRMATION: 'yellow', CONFIRMED: 'green', ACTIVE: 'green', TERMINATED: 'gray', CANCELLED: 'red',
  UNPAID: 'yellow', PAID: 'green', SCHEDULED: 'blue', COMPLETED: 'green', NO_SHOW: 'red', WAITING: 'gray', AGREED: 'green', DECLINED: 'red', WITHDRAWN: 'gray',
  PENDING_LANDLORD: 'yellow', PLANNED: 'yellow', LEFT: 'gray', ACCEPTED: 'green', RESOLVED: 'green', REVOKED: 'red',
  APPROVED_WAITING_CONFIRMATION: 'yellow', READY_TO_APPLY: 'blue', OVERDUE: 'red', PENDING_CONSENT: 'yellow', ENDED: 'gray', INVESTIGATING: 'blue', DISMISSED: 'gray',
  EXPIRED: 'gray', SUPERSEDED: 'gray', IMPORTED: 'green', STAGED: 'yellow', ARCHIVED: 'gray', LOCKED: 'red', DISABLED: 'gray', DELETED: 'gray',
};
export function Badge({ status, children, tone = 'gray' }) { return <span className={`pill ${STATUS_TONES[status] || tone}`}>{children || (status ? displayFieldValue('status', status) : null)}</span>; }
export function Empty({ title = 'Chưa có dữ liệu', children, icon = 'inbox', action }) { return <div className="empty-state"><Icon name={icon} /><div><strong>{title}</strong><p>{children}</p>{action}</div></div>; }
export function PageHeader({ title, description, children }) { return <div className="page-heading"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{children && <div className="heading-actions">{children}</div>}</div>; }
export function Section({ title, action, children, className = '' }) { return <section className={className}><div className="section-bar"><h2>{title}</h2>{action}</div>{children}</section>; }
export function Field({ label, children, full, ...props }) { return <label className={`field ${full ? 'full' : ''}`} {...props}>{label}{children}</label>; }
export function Tabs({ items, value, onChange, label = 'Lọc danh sách' }) { return <div className="segmented" role="group" aria-label={label}>{items.map(([id, text]) => <button key={id} type="button" className={value === id ? 'active' : ''} aria-pressed={value === id} onClick={() => onChange(id)}>{text}</button>)}</div>; }
export function Table({ columns, rows, empty = 'Chưa có mục nào', rowKey = 'id' }) {
  return <div className="table-surface table-scroll">{rows.length ? <table>
    <thead><tr>{columns.map((c, index) => <th scope="col" key={c.key || index}>{c.label || <span className="sr-only">Thao tác</span>}</th>)}</tr></thead>
    <tbody>{rows.map((row, index) => <tr key={row[rowKey] || index}>
      {columns.map((c, index) => <td key={c.key || index} className={c.actions ? 'actions-cell' : ''}
        data-label={typeof c.label === 'string' ? c.label : undefined}>{c.render ? c.render(row) : row[c.key]}</td>)}
    </tr>)}</tbody>
  </table> : <Empty title={empty} />}</div>;
}
export function TextLink({ children, to }) { const { navigate } = useApp(); return <Button variant="text-button" onClick={() => navigate(to)}>{children}<Icon name="arrow-right" /></Button>; }
