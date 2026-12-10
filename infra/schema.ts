/**
 * Every table's columns, in one place. Tools get typed writes from this, and infra/tables.ts builds the tables and
 * their row security from it.
 *
 * Times are stored as UTC text in the form yyyy-MM-ddTHH:mm:ssZ, so they sort and compare as strings; the apps turn
 * them into the viewer's local time.
 */
import type { ColumnProps } from '@autessa/cdk';

const UTC = 'UTC time, yyyy-MM-ddTHH:mm:ssZ.';
const utc = (name: string, what: string): ColumnProps => ({ name, type: 'SHORT_TEXT', comment: `${what} ${UTC}` });

export const TIERS = ['ENTERPRISE', 'BUSINESS', 'STANDARD'];
export const PRIORITIES = ['URGENT', 'HIGH', 'NORMAL', 'LOW'];
export const STATUSES = ['NEW', 'OPEN', 'WAITING', 'SOLVED'];
export const CATEGORIES = ['ACCOUNT', 'BILLING', 'SYNC', 'SHARING', 'OTHER'];
export const SLA_STATES = ['ON_TRACK', 'AT_RISK', 'BREACHED'];
export const STAFF_ROLES = ['AGENT', 'LEAD', 'ADMIN', 'AUTOMATION'];

export const COLUMNS = {
  // Settings an admin changes without a deploy: company profile, credit approval threshold, CSAT wording, SLA warning point,
  // and the set-up guide's state: its steps, the portal's own address and the linked support mailbox.
  Settings: [
    { name: 'setting_key', type: 'SHORT_TEXT', nullable: false, indexed: true },
    { name: 'setting_value', type: 'LONG_TEXT' },
    { name: 'description', type: 'SHORT_TEXT', comment: 'What the setting does, in plain words, for the admin screen' },
    { name: 'public', type: 'BOOLEAN', nullable: false, comment: 'True when the customer portal may read it (company name, CSAT wording)' },
  ],
  // B2B customers. Their tier picks the SLA targets and, through routing rules, the team.
  Accounts: [
    { name: 'name', type: 'SHORT_TEXT', nullable: false },
    { name: 'tier', type: 'SINGLE_SELECT', options: TIERS, nullable: false },
    { name: 'domain', type: 'SHORT_TEXT', comment: 'Email domain of the account. A new email from this domain is filed under the account.' },
    { name: 'credit_balance_cents', type: 'INTEGER', comment: 'Total credits applied to the account, in cents' },
  ],
  // People at those accounts. Also the portal's sign-in table (see infra/apps.ts).
  Customers: [
    { name: 'email', type: 'SHORT_TEXT', nullable: false, indexed: true },
    { name: 'password_hash', type: 'LONG_TEXT', comment: 'Set by the portal sign-in. Never shown to anyone.' },
    { name: 'display_name', type: 'SHORT_TEXT' },
    { name: 'account_id', type: 'INTEGER', indexed: true, comment: 'The account this person belongs to' },
  ],
  Teams: [
    { name: 'name', type: 'SHORT_TEXT', nullable: false },
    { name: 'description', type: 'SHORT_TEXT' },
    { name: 'active', type: 'BOOLEAN', nullable: false },
  ],
  // Who works the desk and in what role. Admins change this on the Team screen; a role change needs no deploy.
  StaffMembers: [
    { name: 'email', type: 'SHORT_TEXT', nullable: false, indexed: true, comment: 'The Autessa sign-in email of the staff member' },
    { name: 'name', type: 'SHORT_TEXT', nullable: false },
    { name: 'staff_role', type: 'SINGLE_SELECT', options: STAFF_ROLES, nullable: false, comment: 'AGENT works their team\'s tickets; LEAD also reassigns and approves credits; ADMIN changes configuration; AUTOMATION is the user schedules and triggers run as' },
    { name: 'team_id', type: 'INTEGER', comment: 'The team they belong to' },
    { name: 'active', type: 'BOOLEAN', nullable: false },
    utc('last_assigned_at', 'When routing last gave them a ticket; the next ticket goes to whoever waited longest.'),
  ],
  // SLA targets by tier and priority, in minutes. Data, so an admin can change them.
  SlaPolicies: [
    { name: 'tier', type: 'SINGLE_SELECT', options: TIERS, nullable: false },
    { name: 'priority', type: 'SINGLE_SELECT', options: PRIORITIES, nullable: false },
    { name: 'first_response_minutes', type: 'INTEGER', nullable: false },
    { name: 'resolution_minutes', type: 'INTEGER', nullable: false },
  ],
  // Which team gets a new ticket. The lowest position that matches wins; an ANY rule catches the rest.
  RoutingRules: [
    { name: 'position', type: 'INTEGER', nullable: false },
    { name: 'match_field', type: 'SINGLE_SELECT', options: ['TIER', 'CATEGORY', 'ANY'], nullable: false },
    { name: 'match_value', type: 'SHORT_TEXT', comment: 'The tier or category to match. Empty for ANY.' },
    { name: 'team_id', type: 'INTEGER', nullable: false },
    { name: 'active', type: 'BOOLEAN', nullable: false },
  ],
  // Saved replies. Variables: {{customer.first_name}}, {{customer.name}}, {{account.name}}, {{agent.first_name}}, {{ticket.id}}, {{ticket.subject}}, {{company.name}}.
  Macros: [
    { name: 'title', type: 'SHORT_TEXT', nullable: false },
    { name: 'body', type: 'LONG_TEXT', nullable: false },
    { name: 'active', type: 'BOOLEAN', nullable: false },
  ],
  Tickets: [
    { name: 'customer_id', type: 'INTEGER', nullable: false, indexed: true },
    { name: 'account_id', type: 'INTEGER', indexed: true },
    { name: 'subject', type: 'SHORT_TEXT', nullable: false },
    { name: 'category', type: 'SINGLE_SELECT', options: CATEGORIES, nullable: false },
    { name: 'status', type: 'SINGLE_SELECT', options: STATUSES, nullable: false },
    { name: 'priority', type: 'SINGLE_SELECT', options: PRIORITIES, nullable: false },
    { name: 'channel', type: 'SINGLE_SELECT', options: ['PORTAL', 'STAFF', 'EMAIL'], comment: 'Where the ticket was opened' },
    { name: 'email_thread_id', type: 'SHORT_TEXT', indexed: true, comment: 'The support mailbox thread (Gmail) or conversation (Outlook) the ticket came from, so replies in it join the ticket' },
    { name: 'email_reply_to_id', type: 'SHORT_TEXT', comment: 'The customer\'s latest email in that thread; staff replies answer it in the same thread' },
    { name: 'team_id', type: 'INTEGER', indexed: true },
    { name: 'assignee_email', type: 'SHORT_TEXT', indexed: true, comment: 'Email of the staff member working on it' },
    utc('opened_at', 'When the ticket was opened.'),
    utc('last_message_at', 'When the last public or internal message was added.'),
    utc('first_response_due', 'When the first reply is due under the SLA policy.'),
    utc('resolution_due', 'When the ticket should be solved under the SLA policy.'),
    utc('first_responded_at', 'When staff first replied to the customer.'),
    utc('resolved_at', 'When the ticket was solved.'),
    { name: 'sla_state', type: 'SINGLE_SELECT', options: SLA_STATES, comment: 'Kept current every five minutes by the SLA schedule, and on every reply and status change' },
  ],
  // The conversation. INTERNAL notes are for staff only: row security never shows them to customers.
  Messages: [
    { name: 'ticket_id', type: 'INTEGER', nullable: false, indexed: true },
    { name: 'customer_id', type: 'INTEGER', nullable: false, indexed: true, comment: 'The ticket\'s customer, so row security can limit customers to their own threads' },
    { name: 'visibility', type: 'SINGLE_SELECT', options: ['PUBLIC', 'INTERNAL'], nullable: false },
    { name: 'author_kind', type: 'SINGLE_SELECT', options: ['CUSTOMER', 'STAFF'], nullable: false },
    { name: 'author_email', type: 'SHORT_TEXT' },
    { name: 'author_name', type: 'SHORT_TEXT' },
    { name: 'body', type: 'LONG_TEXT', nullable: false, comment: 'Customer text has card numbers and similar data removed before it is stored' },
    { name: 'redacted_count', type: 'INTEGER', comment: 'How many sensitive values were removed before storing' },
    { name: 'email_message_id', type: 'SHORT_TEXT', indexed: true, comment: 'The support mailbox email this message came from, so an email is never added twice' },
    utc('sent_at', 'When the message was added.'),
  ],
  // Append-only. Every change to a ticket, a credit or the desk's configuration adds one row; nothing changes or removes one.
  AuditEvents: [
    { name: 'ticket_id', type: 'INTEGER', indexed: true, comment: 'The ticket, or 0 for configuration changes' },
    { name: 'entity', type: 'SINGLE_SELECT', options: ['TICKET', 'CREDIT', 'SLA_POLICY', 'ROUTING_RULE', 'MACRO', 'TEAM', 'STAFF', 'SETTING', 'SETUP', 'PORTAL_DOMAIN', 'MAILBOX'], nullable: false },
    { name: 'entity_id', type: 'INTEGER' },
    { name: 'action', type: 'SHORT_TEXT', nullable: false, comment: 'What happened, such as status_changed or credit_approved' },
    { name: 'actor_email', type: 'SHORT_TEXT', nullable: false },
    { name: 'actor_role', type: 'SHORT_TEXT' },
    { name: 'summary', type: 'SHORT_TEXT', nullable: false, comment: 'The change in plain words, as the activity timeline shows it' },
    { name: 'before_value', type: 'LONG_TEXT', comment: 'The changed fields before, as JSON' },
    { name: 'after_value', type: 'LONG_TEXT', comment: 'The changed fields after, as JSON' },
    utc('happened_at', 'When it happened.'),
  ],
  // Account credits. Above the approval threshold (a setting) a credit waits for a team lead; below it, it applies at once.
  CreditRequests: [
    { name: 'account_id', type: 'INTEGER', nullable: false, indexed: true },
    { name: 'ticket_id', type: 'INTEGER', indexed: true },
    { name: 'amount_cents', type: 'INTEGER', nullable: false },
    { name: 'reason', type: 'LONG_TEXT', nullable: false },
    { name: 'status', type: 'SINGLE_SELECT', options: ['PENDING', 'APPLIED', 'DECLINED'], nullable: false },
    { name: 'requested_by', type: 'SHORT_TEXT', nullable: false },
    utc('requested_at', 'When it was requested.'),
    { name: 'decided_by', type: 'SHORT_TEXT' },
    utc('decided_at', 'When a lead approved or declined it, or when it applied directly.'),
    { name: 'decision_note', type: 'SHORT_TEXT' },
  ],
  // One rating per solved ticket, from its customer.
  CsatRatings: [
    { name: 'ticket_id', type: 'INTEGER', nullable: false, indexed: true },
    { name: 'customer_id', type: 'INTEGER', nullable: false, indexed: true },
    { name: 'score', type: 'INTEGER', nullable: false, comment: '1 (poor) to 5 (great)' },
    { name: 'comment', type: 'LONG_TEXT' },
    utc('rated_at', 'When the customer rated the ticket.'),
  ],
  Articles: [
    { name: 'title', type: 'SHORT_TEXT', nullable: false },
    { name: 'body', type: 'LONG_TEXT', nullable: false },
    { name: 'category', type: 'SHORT_TEXT' },
    { name: 'published', type: 'BOOLEAN', nullable: false },
  ],
} satisfies Record<string, ColumnProps[]>;

export type TableName = keyof typeof COLUMNS;
export const TABLE_NAMES = Object.keys(COLUMNS) as TableName[];

/** Rows can be added but never changed or removed: the platform enforces it, and no tool may declare an update. */
export const APPEND_ONLY: TableName[] = ['AuditEvents'];

/** The tenant table name for each logicalId: helpdesk_ plus snake case. */
export const tableName = (id: TableName): string => `helpdesk_${id.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase()}`;
