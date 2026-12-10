// The customer portal. Every tool works on the signed-in customer's own records, found from the identity Autessa
// gives the tool; nothing a customer sends can name another customer.
import { CUSTOMER, STAFF, TICKET_ID, inDomain, opt, req } from './_shared';

export const tools = inDomain('portal', [
  {
    name: 'get_portal_settings',
    description: 'The wording, branding and choices the portal shows: company and support team names, logo, brand color, business hours, the support email address, welcome line, ticket categories and the rating question.',
    roles: [...CUSTOMER, ...STAFF],
    returns: 'companyName, supportTeamName, productName, logoUrl, brandColor, hours, supportEmail, welcome, categories, csatQuestion and csatThanks.',
    reads: ['Settings'],
    libs: ['settings'],
  },
  {
    name: 'my_tickets',
    description: 'The signed-in customer\'s tickets, newest first.',
    roles: CUSTOMER,
    returns: 'tickets with status, dates and whether they have been rated.',
    reads: ['Tickets', 'CsatRatings'],
  },
  {
    name: 'get_my_ticket',
    description: 'One of the signed-in customer\'s tickets with the public conversation. Internal notes are never included.',
    roles: CUSTOMER,
    args: { ticketId: TICKET_ID },
    returns: 'the ticket, its public messages oldest first, its rating if any, and whether it can be rated.',
    reads: ['Tickets', 'Messages', 'CsatRatings'],
  },
  {
    name: 'reply_to_my_ticket',
    description: 'Add a reply to one of the signed-in customer\'s tickets. A solved or waiting ticket opens again. Card numbers and similar data are removed first.',
    roles: CUSTOMER,
    args: { ticketId: TICKET_ID, message: req('string', 'The reply') },
    returns: 'the message id and how many sensitive values were removed.',
    reads: ['Tickets'],
    inserts: ['Messages'],
    libs: ['redact'],
  },
  {
    name: 'rate_my_ticket',
    description: 'Rate a solved ticket from 1 (poor) to 5 (great), with an optional comment. One rating per ticket.',
    roles: CUSTOMER,
    args: { ticketId: TICKET_ID, score: req('integer', '1 to 5'), comment: opt('string', 'Anything else the customer wants to say') },
    returns: 'the rating.',
    reads: ['Tickets', 'CsatRatings'],
    inserts: ['CsatRatings'],
    libs: ['redact'],
  },
]);
