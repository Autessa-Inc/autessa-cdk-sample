// The support mailbox. A person connects a Gmail or Outlook account in Autessa (a deploy can't: it's an OAuth sign-in),
// then an admin picks it in the set-up guide and the desk saves its connection id in Settings. From then on:
// - every few minutes, check_support_mailbox turns new emails into tickets and replies into messages on their ticket;
// - staff replies go out from that mailbox (reply_to_customer), in the customer's thread when there is one.
// Linking, testing and changing the mailbox is for admins only.
import { ADMIN, AUTOMATION, inDomain, opt, req } from './_shared';

/** The mail actions each tool may call, by provider. A tool gets only the ones it lists. */
const SEND = { GMAIL_SEND: 'GmailSendEmail', OUTLOOK_SEND: 'OutlookSendEmail' };

export const tools = inDomain('mailbox', [
  {
    name: 'list_mailbox_accounts',
    description: 'The Gmail or Outlook accounts connected in Autessa that you can use, to pick the support mailbox from.',
    roles: ADMIN,
    args: { provider: req('string', 'GMAIL or OUTLOOK') },
    returns: 'accounts with their id, name, address and whether the connection works.',
    reads: ['Settings'],
    libs: ['settings', 'mail'],
  },
  {
    name: 'link_support_mailbox',
    description: 'Use one connected Gmail or Outlook account as the support mailbox: new emails to it become tickets, and staff replies are sent from it.',
    roles: ADMIN,
    args: { provider: req('string', 'GMAIL or OUTLOOK'), connectorId: req('string', 'The account, from list_mailbox_accounts') },
    returns: 'the linked mailbox\'s provider and address.',
    reads: ['Settings'],
    inserts: ['Settings', 'AuditEvents'],
    updates: ['Settings'],
    libs: ['settings', 'audit', 'setup', 'mail'],
  },
  {
    name: 'list_mailbox_folders',
    description: 'The labels (Gmail) or folders (Outlook) of the support mailbox, to choose where handled emails are filed.',
    roles: ADMIN,
    returns: 'folders with their id and name.',
    reads: ['Settings'],
    libs: ['settings', 'mail'],
  },
  {
    name: 'set_mailbox_folder',
    description: 'Choose the label or folder handled emails are filed in, or leave them in the inbox (they are always marked read).',
    roles: ADMIN,
    args: { folderId: opt('string', 'The label or folder, from list_mailbox_folders. Leave it out to keep emails in the inbox.') },
    returns: 'the chosen folder\'s name, or null for the inbox.',
    reads: ['Settings'],
    inserts: ['Settings', 'AuditEvents'],
    updates: ['Settings'],
    libs: ['settings', 'audit', 'mail'],
  },
  {
    name: 'send_mailbox_test_email',
    description: 'Send a test email from the support mailbox to yourself, to check the mailbox can send.',
    roles: ADMIN,
    returns: 'who the email went to and which mailbox sent it.',
    reads: ['Settings'],
    inserts: ['Settings', 'AuditEvents'],
    updates: ['Settings'],
    libs: ['settings', 'audit', 'mail'],
    calls: SEND,
  },
  {
    name: 'unlink_support_mailbox',
    description: 'Stop using the support mailbox. Emails to it no longer become tickets, and replies go out from Autessa\'s own address.',
    roles: ADMIN,
    returns: 'the address that was unlinked.',
    reads: ['Settings'],
    inserts: ['Settings', 'AuditEvents'],
    updates: ['Settings'],
    libs: ['settings', 'audit', 'setup', 'mail'],
  },
  {
    name: 'check_support_mailbox',
    description: 'Runs every three minutes, and when an admin chooses Check now: each unread email in the support mailbox becomes a new ticket, or a reply on its ticket when the subject has the ticket\'s reference or it is in the ticket\'s thread. Sensitive data is removed before storing; routing and SLA timers start as for any ticket; each email is then marked read.',
    roles: AUTOMATION,
    returns: 'how many emails were read, and the tickets created or added to.',
    reads: ['Settings', 'Tickets', 'Messages', 'Customers', 'Accounts'],
    inserts: ['Tickets', 'Messages', 'Customers', 'Accounts', 'Settings', 'AuditEvents'],
    updates: ['Tickets', 'Settings'],
    libs: ['settings', 'audit', 'redact', 'mail'],
    calls: {
      GMAIL_LIST: 'GmailListUnread', GMAIL_READ: 'GmailMarkAsRead', GMAIL_FILE: 'GmailMoveToLabel',
      OUTLOOK_LIST: 'OutlookListUnread', OUTLOOK_GET: 'OutlookGetMessage', OUTLOOK_READ: 'OutlookMarkAsRead', OUTLOOK_FILE: 'OutlookMoveToFolder',
    },
  },
]);
