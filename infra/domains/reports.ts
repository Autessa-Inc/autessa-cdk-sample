// Reports for team leads and admins. Each is one small read tool; all of them count tickets, none show money.
import { LEADS, inDomain, opt } from './_shared';

const DAYS = { days: opt('integer', 'The period in days, counting back from now (default 30)') };

export const tools = inDomain('reports', [
  {
    name: 'report_volume',
    description: 'Tickets opened in a period, counted by status, priority and team.',
    roles: LEADS,
    args: DAYS,
    returns: 'total, byStatus, byPriority and byTeam counts.',
    reads: ['Tickets', 'Teams'],
    libs: ['reports'],
  },
  {
    name: 'report_sla_attainment',
    description: 'Of the tickets solved in a period, the share that met their first-response and resolution targets, overall and by team.',
    roles: LEADS,
    args: DAYS,
    returns: 'solved, met and percent, overall and by team.',
    reads: ['Tickets', 'Teams', 'Settings'],
    libs: ['reports', 'sla'],
  },
  {
    name: 'report_backlog',
    description: 'Unsolved tickets now, by team and SLA state.',
    roles: LEADS,
    returns: 'per team: open, on track, at risk, breached and unassigned counts.',
    reads: ['Tickets', 'Teams'],
    libs: ['reports'],
  },
  {
    name: 'report_csat',
    description: 'Customer ratings in a period: the average, how many, the spread from 1 to 5, and by team.',
    roles: LEADS,
    args: DAYS,
    returns: 'average, responses, byScore and byTeam.',
    reads: ['CsatRatings', 'Tickets', 'Teams'],
    libs: ['reports'],
  },
]);
