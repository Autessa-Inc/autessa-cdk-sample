// Account credits. Up to the approval threshold (a setting) a credit applies at once; above it, it waits for a team
// lead, who can't approve their own request. Every step is in the audit trail.
import { LEADS, STAFF, inDomain, opt, req } from './_shared';

export const tools = inDomain('credits', [
  {
    name: 'request_credit',
    description: 'Credit an account. At or under the approval threshold it applies now; above it, it waits for a team lead.',
    roles: STAFF,
    args: {
      accountId: req('integer', 'The account'),
      amountCents: req('integer', 'The credit in cents, for example 2500 for 25.00'),
      reason: req('string', 'Why, for the approver and the audit trail'),
      ticketId: opt('integer', 'The ticket it relates to'),
    },
    returns: 'the credit request, with status APPLIED or PENDING.',
    reads: ['Tickets', 'Settings'],
    inserts: ['CreditRequests', 'AuditEvents'],
    updates: ['Accounts'],
    libs: ['tickets', 'audit'],
  },
  {
    name: 'list_pending_credits',
    description: 'Credits waiting for a team lead\'s approval.',
    roles: LEADS,
    returns: 'pending credit requests with account and requester.',
    reads: ['CreditRequests', 'Accounts'],
  },
  {
    name: 'approve_credit',
    description: 'Approve a pending credit, which applies it to the account. You can\'t approve a credit you asked for.',
    roles: LEADS,
    args: { creditId: req('integer', 'The credit request'), note: opt('string', 'A note for the requester') },
    returns: 'the applied credit and the account\'s new credit balance.',
    updates: ['CreditRequests', 'Accounts'],
    inserts: ['AuditEvents'],
    libs: ['audit'],
  },
  {
    name: 'decline_credit',
    description: 'Decline a pending credit. Nothing is applied to the account.',
    roles: LEADS,
    args: { creditId: req('integer', 'The credit request'), note: req('string', 'Why, for the requester') },
    returns: 'the declined request.',
    updates: ['CreditRequests'],
    inserts: ['AuditEvents'],
    libs: ['audit'],
  },
]);
