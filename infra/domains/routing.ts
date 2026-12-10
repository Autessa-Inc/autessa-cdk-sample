// Automatic steps. Each runs from a table trigger or a schedule (infra/automation.ts) as the deploying user.
import { AUTOMATION, inDomain, req } from './_shared';

export const tools = inDomain('routing', [
  {
    name: 'route_new_ticket',
    description: 'Runs when a ticket is added: works out its SLA due times from the account tier and priority, picks the team from the routing rules, and gives it to the next person in that team.',
    roles: AUTOMATION,
    args: { ticketId: req('integer', 'The new ticket') },
    returns: 'the team, assignee and SLA due times.',
    reads: ['Accounts', 'Customers', 'SlaPolicies', 'RoutingRules', 'Teams', 'Settings'],
    updates: ['Tickets', 'StaffMembers'],
    inserts: ['AuditEvents'],
    libs: ['tickets', 'routing', 'audit'],
  },
  {
    name: 'reopen_on_customer_reply',
    description: 'Runs when a customer replies: a waiting or solved ticket opens again and its SLA state is brought up to date.',
    roles: AUTOMATION,
    args: { messageId: req('integer', 'The customer\'s message') },
    returns: 'the ticket\'s status.',
    reads: ['Messages', 'Customers', 'Settings'],
    updates: ['Tickets'],
    inserts: ['AuditEvents'],
    libs: ['tickets', 'audit'],
  },
  {
    name: 'refresh_sla_states',
    description: 'Runs every five minutes: marks open tickets On track, At risk or Breached, and records each new breach in the audit trail.',
    roles: AUTOMATION,
    returns: 'how many tickets were checked and changed.',
    reads: ['Settings'],
    updates: ['Tickets'],
    inserts: ['AuditEvents'],
    libs: ['tickets', 'audit'],
  },
]);
