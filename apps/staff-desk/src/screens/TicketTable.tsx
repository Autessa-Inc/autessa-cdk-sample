// The dense ticket table used by the queues and the account screen. Every column sorts.
import type { Ticket } from '../api';
import { Avatar, dueText, formatDate, PRIORITY_ORDER, PriorityBadge, SlaBadge, SortableTable, STATUS_ORDER, StatusBadge, TierBadge, TimeAgo, type Column } from '../ui';

const SLA_ORDER = ['BREACHED', 'AT_RISK', 'ON_TRACK'];
const TIER_ORDER = ['ENTERPRISE', 'BUSINESS', 'STANDARD'];

/** The target that matters now: first response until someone replies, then resolution. */
export function nextDue(t: Ticket): { label: string; at: string | null } {
  if (t.status === 'SOLVED') return { label: 'Solved', at: t.resolvedAt };
  if (!t.firstRespondedAt && t.firstResponseDue) return { label: 'First reply', at: t.firstResponseDue };
  return { label: 'Resolution', at: t.resolutionDue };
}

export function SlaCell({ t }: { t: Ticket }) {
  const due = nextDue(t);
  return (
    <span className="sla-cell">
      <SlaBadge state={t.slaState} />
      {t.status !== 'SOLVED' && due.at ? <span className="cell-sub" title={`${due.label} ${formatDate(due.at)}`}>{dueText(due.at, t.slaState)}</span> : null}
    </span>
  );
}

const COLUMNS: Column<Ticket>[] = [
  { key: 'id', label: '#', width: '64px', render: (t) => <span className="cell-id">#{t.id}</span>, sortValue: (t) => t.id },
  { key: 'subject', label: 'Subject', render: (t) => <span className="ticket-subject" title={t.subject}>{t.subject}</span>, sortValue: (t) => t.subject },
  {
    key: 'customer',
    label: 'Customer',
    render: (t) => (
      <span className="cell-customer">
        <span className="name">{t.customer?.name ?? 'Unknown'}</span>
        {t.account ? <span className="company">{t.account.name}</span> : null}
      </span>
    ),
    sortValue: (t) => t.customer?.name ?? '',
  },
  { key: 'tier', label: 'Tier', render: (t) => <TierBadge tier={t.account?.tier} />, sortValue: (t) => TIER_ORDER.indexOf(t.account?.tier ?? '') },
  { key: 'status', label: 'Status', render: (t) => <StatusBadge status={t.status} />, sortValue: (t) => STATUS_ORDER.indexOf(t.status) },
  { key: 'priority', label: 'Priority', render: (t) => <PriorityBadge priority={t.priority} />, sortValue: (t) => PRIORITY_ORDER.indexOf(t.priority) },
  {
    key: 'sla',
    label: 'SLA',
    render: (t) => <SlaCell t={t} />,
    // Worst state first, then whatever is due soonest.
    sortValue: (t) => `${SLA_ORDER.indexOf(t.slaState)}-${t.status === 'SOLVED' ? '9' : nextDue(t).at ?? '9'}`,
  },
  { key: 'team', label: 'Team', render: (t) => <span className="cell-sub">{t.team?.name ?? 'No team'}</span>, sortValue: (t) => t.team?.name ?? '~' },
  {
    key: 'assignee',
    label: 'Assignee',
    render: (t) => t.assignee ? (
      <span className="person" title={t.assignee.email}><Avatar name={t.assignee.name} /><span className="person-name">{t.assignee.name}</span></span>
    ) : (
      <span className="person cell-sub"><span className="avatar-empty" aria-hidden="true" />Unassigned</span>
    ),
    sortValue: (t) => t.assignee?.name ?? '~',
  },
  { key: 'openedAt', label: 'Opened', render: (t) => <span className="cell-sub">{formatDate(t.openedAt)}</span>, sortValue: (t) => t.openedAt ?? '' },
  { key: 'updatedAt', label: 'Updated', render: (t) => <span className="cell-sub"><TimeAgo iso={t.lastMessageAt ?? t.updatedAt} /></span>, sortValue: (t) => t.lastMessageAt ?? t.updatedAt ?? '' },
];

export function TicketTable({ tickets, empty, onOpen, initialSort }: { tickets: Ticket[]; empty: string; onOpen: (t: Ticket) => void; initialSort?: { key: string; desc: boolean } }) {
  return <SortableTable rows={tickets} columns={COLUMNS} initialSort={initialSort ?? { key: 'sla', desc: false }} onOpen={onOpen} empty={empty} />;
}
