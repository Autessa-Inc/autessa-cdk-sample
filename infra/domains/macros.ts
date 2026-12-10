// Saved replies. Admins keep them; everyone on the desk can put one in the reply box.
import { ADMIN, STAFF, TICKET_ID, inDomain, opt, req } from './_shared';

export const tools = inDomain('macros', [
  {
    name: 'list_macros',
    description: 'The saved replies. Admins also see ones that are turned off.',
    roles: STAFF,
    returns: 'macros with title, body and whether they are on, and the variables a body can use.',
    reads: ['Macros'],
    libs: ['macros'],
  },
  {
    name: 'render_macro',
    description: 'A saved reply filled in for a ticket: variables such as customer.first_name, in double braces, are replaced.',
    roles: STAFF,
    args: { macroId: req('integer', 'The saved reply'), ticketId: TICKET_ID },
    returns: 'the text to put in the reply box.',
    reads: ['Macros', 'Tickets', 'Customers', 'Accounts', 'Settings'],
    libs: ['macros', 'tickets'],
  },
  {
    name: 'create_macro',
    description: 'Add a saved reply.',
    roles: ADMIN,
    args: { title: req('string', 'A short name'), body: req('string', 'The reply. Variables such as customer.first_name go in double braces.') },
    returns: 'the new macro.',
    inserts: ['Macros', 'AuditEvents'],
    libs: ['audit'],
  },
  {
    name: 'update_macro',
    description: 'Change a saved reply, or turn it off.',
    roles: ADMIN,
    args: { macroId: req('integer', 'The saved reply'), title: opt('string', 'A short name'), body: opt('string', 'The reply'), active: opt('boolean', 'false turns it off') },
    returns: 'the updated macro.',
    updates: ['Macros'],
    inserts: ['AuditEvents'],
    libs: ['audit'],
  },
]);
