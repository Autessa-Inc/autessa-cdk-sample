// Customer accounts (B2B companies) and how they're doing.
import { STAFF, inDomain, req } from './_shared';

export const tools = inDomain('accounts', [
  {
    name: 'list_accounts',
    description: 'Every account with its tier and ticket counts.',
    roles: STAFF,
    returns: 'accounts with tier, people, open tickets and breached tickets.',
    reads: ['Accounts', 'Customers', 'Tickets'],
  },
  {
    name: 'get_account',
    description: 'One account: its people, its tickets the caller may work, SLA attainment and credits.',
    roles: STAFF,
    args: { accountId: req('integer', 'The account') },
    returns: 'the account, people, tickets, SLA attainment over the last 90 days, and credit requests.',
    reads: ['Accounts', 'Customers', 'Tickets', 'Teams', 'CreditRequests', 'Settings'],
    libs: ['tickets'],
  },
]);
