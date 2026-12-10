// The queues in the sidebar. Each filters the tickets list_tickets returned, which are already only the ones the
// signed-in person may work (their team's, or every team's for admins).
import type { Profile, Ticket } from './api';

export type QueueKey = 'mine' | 'team' | 'unassigned' | 'at-risk' | 'breached' | 'solved' | 'all';

export interface Queue {
  key: QueueKey;
  label: string;
  /** What the queue shows, for its empty state. */
  empty: string;
  adminOnly?: boolean;
}

export const QUEUES: Queue[] = [
  { key: 'mine', label: 'My tickets', empty: 'Nothing is assigned to you right now.' },
  { key: 'team', label: 'My team', empty: 'Your team has no unsolved tickets.' },
  { key: 'unassigned', label: 'Unassigned', empty: 'Every unsolved ticket has someone working it.' },
  { key: 'at-risk', label: 'At risk', empty: 'No tickets are close to missing their SLA.' },
  { key: 'breached', label: 'Breached', empty: 'No unsolved tickets have missed their SLA.' },
  { key: 'solved', label: 'Solved', empty: 'No solved tickets yet.' },
  { key: 'all', label: 'All tickets', empty: 'There are no tickets yet.', adminOnly: true },
];

export function inQueue(t: Ticket, key: QueueKey, me: Profile): boolean {
  const open = t.status !== 'SOLVED';
  switch (key) {
    case 'mine': return open && t.assignee?.email === me.email;
    case 'team': return open && !!me.team && t.team?.id === me.team.id;
    case 'unassigned': return open && !t.assignee;
    case 'at-risk': return open && t.slaState === 'AT_RISK';
    case 'breached': return open && t.slaState === 'BREACHED';
    case 'solved': return !open;
    default: return true;
  }
}

export const queueOf = (key: string | undefined): Queue => QUEUES.find((q) => q.key === key) ?? QUEUES[0]!;
