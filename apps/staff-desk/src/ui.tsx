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

/** URGENT -> Urgent, ON_TRACK -> On track. */
export function word(v: string | null | undefined): string {
  if (!v) return '';
  const s = v.toLowerCase().replace(/_/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const ROLE_LABEL: Record<string, string> = { agent: 'Agent', lead: 'Team lead', admin: 'Admin', automation: 'Automation', AGENT: 'Agent', LEAD: 'Team lead', ADMIN: 'Admin' };
export const roleLabel = (r: string): string => ROLE_LABEL[r] ?? word(r);

/** 90 -> "1 h 30 min", 1440 -> "1 day", 2880 -> "2 days". */
export function formatMinutes(min: number): string {
  if (min < 60) return `${min} min`;
  if (min % 1440 === 0) return `${min / 1440} day${min === 1440 ? '' : 's'}`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/**
 * A due time relative to now: "due in 2h", "3h late". The server's SLA state decides: a ticket it hasn't marked
 * Breached never shows as late (the schedule may simply not have run since), it shows "due now".
 */
export function dueText(iso: string | null | undefined, state?: string): string {
  if (!iso) return '';
  const diff = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
  const abs = Math.abs(diff);
  const span = abs < 60 ? `${abs}m` : abs < 2880 ? `${Math.round(abs / 60)}h` : `${Math.round(abs / 1440)}d`;
  if (diff >= 0) return `due in ${span}`;
  return state === undefined || state === 'BREACHED' ? `${span} late` : 'due now';
}

export function SlaBadge({ state }: { state: string }) {
  const cls = state === 'BREACHED' ? 'sla-breached' : state === 'AT_RISK' ? 'sla-at-risk' : 'sla-on-track';
  return (
    <span className={`pill ${cls}`}>
      <span className="pill-dot" aria-hidden="true" />
      {word(state) || 'On track'}
    </span>
  );
}

export function TierBadge({ tier }: { tier: string | null | undefined }) {
  if (!tier) return <span className="cell-sub">None</span>;
  return <span className={`tier tier-${tier.toLowerCase()}`}>{word(tier)}</span>;
}

export const money = (cents: number): string => (cents / 100).toLocaleString(undefined, { style: 'currency', currency: 'USD' });

/** A page heading with an optional line of explanation and actions on the right. */
export function PageHeader({ title, intro, actions }: { title: string; intro?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {intro ? <p className="page-intro">{intro}</p> : null}
      </div>
      {actions ? <div className="page-actions">{actions}</div> : null}
    </div>
  );
}

/** A panel embedded on the page, for creating or editing one thing without leaving the screen. */
export function Panel({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  return (
    <section className="panel" aria-label={title}>
      <div className="panel-head">
        <h2>{title}</h2>
        <button type="button" className="icon-button" aria-label="Close" onClick={onClose}>×</button>
      </div>
      <div className="panel-body">{children}</div>
      {footer ? <div className="panel-foot">{footer}</div> : null}
    </section>
  );
}

export function StatTile({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'danger' | 'warning' | 'success' }) {
  return (
    <div className={`stat${tone ? ` stat-${tone}` : ''}`}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub ? <div className="stat-sub">{sub}</div> : null}
    </div>
  );
}

/** A horizontal bar for a count out of a maximum. */
export function Bar({ value, max, tone }: { value: number; max: number; tone?: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <span className="bar" aria-hidden="true">
      <span className={`bar-fill${tone ? ` bar-${tone}` : ''}`} style={{ width: `${pct}%` }} />
    </span>
  );
}
