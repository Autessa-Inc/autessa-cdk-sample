// Small building blocks shared by both apps: a sortable table, status pills, avatars, a dialog and date formatting.
// The same file is in both apps, because each app is deployed on its own.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

const STATUS_LABEL: Record<string, string> = { NEW: 'New', OPEN: 'Open', WAITING: 'Waiting on customer', SOLVED: 'Solved' };
const PRIORITY_LABEL: Record<string, string> = { LOW: 'Low', NORMAL: 'Normal', HIGH: 'High', URGENT: 'Urgent' };
export const STATUS_ORDER = ['NEW', 'OPEN', 'WAITING', 'SOLVED'];
export const PRIORITY_ORDER = ['URGENT', 'HIGH', 'NORMAL', 'LOW'];

export const statusLabel = (s: string): string => STATUS_LABEL[s] ?? s;
export const priorityLabel = (p: string): string => PRIORITY_LABEL[p] ?? p;

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`pill status-${status.toLowerCase()}`}>
      <span className="pill-dot" aria-hidden="true" />
      {statusLabel(status)}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  return (
    <span className={`priority priority-${priority.toLowerCase()}`}>
      <span className="priority-icon" aria-hidden="true" />
      {priorityLabel(priority)}
    </span>
  );
}

/** "jane.doe@example.com" → "Jane Doe". Used for avatars and short names. */
export function displayName(nameOrEmail: string): string {
  const local = nameOrEmail.includes('@') ? nameOrEmail.split('@')[0]! : nameOrEmail;
  return local
    .split(/[._\-\s]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

const AVATAR_TONES = 6;
/** A small circle with someone's initials. */
export function Avatar({ name, size = 'sm' }: { name: string; size?: 'sm' | 'md' }) {
  const words = displayName(name).split(' ').filter(Boolean);
  const initials = ((words[0]?.[0] ?? '?') + (words.length > 1 ? words[words.length - 1]![0] : '')).toUpperCase();
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return <span className={`avatar avatar-${size} tone-${hash % AVATAR_TONES}`} aria-hidden="true">{initials}</span>;
}

const dateFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : dateFormat.format(d);
}

/** "just now", "5m ago", "3h ago", "2d ago"; older than a week shows the date. */
export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const mins = Math.round((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(iso);
}

/** A relative time with the full date on hover. */
export function TimeAgo({ iso }: { iso: string | null | undefined }) {
  return <time dateTime={iso ?? undefined} title={formatDate(iso)}>{timeAgo(iso)}</time>;
}

export interface Column<T> {
  key: string;
  label: string;
  render: (row: T) => ReactNode;
  /** The value to sort by. Strings sort alphabetically, numbers numerically. */
  sortValue: (row: T) => string | number;
  width?: string;
}

/** A full-width table. Every column sorts: click its heading, click again to reverse. */
export function SortableTable<T extends { id: number }>({ rows, columns, initialSort, onOpen, empty }: { rows: T[]; columns: Column<T>[]; initialSort: { key: string; desc: boolean }; onOpen?: (row: T) => void; empty: ReactNode }) {
  const [sort, setSort] = useState(initialSort);
  const sorted = useMemo(() => {
    const col = columns.find((c) => c.key === sort.key) ?? columns[0]!;
    const copy = [...rows];
    copy.sort((a, b) => {
      const x = col.sortValue(a);
      const y = col.sortValue(b);
      const cmp = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true, sensitivity: 'base' });
      return (sort.desc ? -cmp : cmp) || a.id - b.id;
    });
    return copy;
  }, [rows, columns, sort]);

  if (!rows.length) return <div className="empty">{empty}</div>;
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((c) => {
              const active = sort.key === c.key;
              return (
                <th key={c.key} style={c.width ? { width: c.width } : undefined} aria-sort={active ? (sort.desc ? 'descending' : 'ascending') : 'none'}>
                  <button type="button" className={`sort-button${active ? ' active' : ''}`} onClick={() => setSort({ key: c.key, desc: active ? !sort.desc : false })}>
                    {c.label}
                    <span className="sort-mark" aria-hidden="true">{active ? (sort.desc ? '↓' : '↑') : '↕'}</span>
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr key={row.id} className={onOpen ? 'clickable' : undefined} onClick={onOpen ? () => onOpen(row) : undefined} tabIndex={onOpen ? 0 : undefined} onKeyDown={onOpen ? (e) => { if (e.key === 'Enter') onOpen(row); } : undefined}>
              {columns.map((c) => <td key={c.key} data-label={c.label}>{c.render(row)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A modal dialog with a title, closed with Escape, the close button or a click outside. */
export function Dialog({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    ref.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="dialog-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="dialog" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <div className="dialog-header">
          <h2>{title}</h2>
          <button type="button" className="icon-button" aria-label="Close" onClick={onClose}>×</button>
        </div>
        <div className="dialog-body">{children}</div>
        {footer ? <div className="dialog-footer">{footer}</div> : null}
      </div>
    </div>
  );
}

export function Notice({ kind, children }: { kind: 'error' | 'success' | 'info'; children: ReactNode }) {
  return <div className={`notice notice-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>{children}</div>;
}

// ---- Customer wording ----------------------------------------------------------------------------------------------
// Customers don't need the desk's internal steps: New and Open are both "Open", and Waiting means it's their turn.
const CUSTOMER_STATUS: Record<string, { label: string; tone: string; order: number }> = {
  NEW: { label: 'Open', tone: 'open', order: 1 },
  OPEN: { label: 'Open', tone: 'open', order: 1 },
  WAITING: { label: 'Waiting on you', tone: 'waiting', order: 0 },
  SOLVED: { label: 'Solved', tone: 'solved', order: 2 },
};
export const customerStatusOrder = (s: string): number => CUSTOMER_STATUS[s]?.order ?? 9;

export function CustomerStatus({ status }: { status: string }) {
  const s = CUSTOMER_STATUS[status] ?? { label: status, tone: 'open', order: 9 };
  return (
    <span className={`pill status-${s.tone}`}>
      <span className="pill-dot" aria-hidden="true" />
      {s.label}
    </span>
  );
}

/** ACCOUNT -> Account. The portal's own list (from settings) is used when it has a label for the value. */
export function categoryLabel(value: string, categories?: Array<{ value: string; label: string }>): string {
  const known = categories?.find((c) => c.value === value);
  if (known) return known.label;
  const s = value.toLowerCase().replace(/_/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const DAY_NAMES: Array<[string, string]> = [['MON', 'Mon'], ['TUE', 'Tue'], ['WED', 'Wed'], ['THU', 'Thu'], ['FRI', 'Fri'], ['SAT', 'Sat'], ['SUN', 'Sun']];
/** ["MON".."FRI"] -> "Mon to Fri"; other sets are listed. */
export function daysText(days: string[]): string {
  const keys = DAY_NAMES.map((d) => d[0]);
  const idx = days.map((d) => keys.indexOf(d)).filter((i) => i >= 0).sort((a, b) => a - b);
  if (!idx.length) return 'by appointment';
  const run = idx.every((v, i) => i === 0 || v === idx[i - 1]! + 1);
  if (run && idx.length > 2) return `${DAY_NAMES[idx[0]!]![1]} to ${DAY_NAMES[idx[idx.length - 1]!]![1]}`;
  return idx.map((i) => DAY_NAMES[i]![1]).join(', ');
}
