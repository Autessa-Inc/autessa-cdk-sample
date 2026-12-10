// Made-up sample data for `npx autessa-cdk dev`. Quillfeather and its customers are fictional, and every address uses
// the reserved .example domain. Times are minutes before "now", so SLA states look the same whenever you run it.
//
// Ids are fixed and don't overlap across tables, so the data reads like a real desk: teams 11+, staff 21+, accounts
// 41+, customers 61+, articles 101+, SLA policies 151+, routing rules 201+, macros 231+, settings 261+, tickets 1001+,
// messages 2001+, credits 3001+, ratings 4001+, audit events 5001+.

export const AUTOMATION_EMAIL = 'owner@example.test'; // who triggers and schedules run as in `dev`

export const TEAMS = [
  { id: 11, name: 'Enterprise desk', description: 'Every ticket from Enterprise accounts', active: true },
  { id: 12, name: 'Billing', description: 'Invoices, seats and refunds', active: true },
  { id: 13, name: 'General support', description: 'Everything else', active: true },
];

export const STAFF = [
  { id: 21, email: 'maya@quillfeather.example', name: 'Maya Chen', staff_role: 'LEAD', team_id: 11, active: true, last_assigned_at: null },
  { id: 22, email: 'sam@quillfeather.example', name: 'Sam Rivera', staff_role: 'AGENT', team_id: 11, active: true, last_assigned_at: null },
  { id: 23, email: 'priya@quillfeather.example', name: 'Priya Shah', staff_role: 'AGENT', team_id: 13, active: true, last_assigned_at: null },
  { id: 24, email: 'leo@quillfeather.example', name: 'Leo Martins', staff_role: 'LEAD', team_id: 13, active: true, last_assigned_at: null },
  { id: 25, email: 'jordan@quillfeather.example', name: 'Jordan Blake', staff_role: 'AGENT', team_id: 12, active: true, last_assigned_at: null },
  { id: 26, email: 'alex@quillfeather.example', name: 'Alex Kim', staff_role: 'ADMIN', team_id: 13, active: true, last_assigned_at: null },
  { id: 27, email: AUTOMATION_EMAIL, name: 'Help desk automation', staff_role: 'AUTOMATION', team_id: null, active: true, last_assigned_at: null },
];

export const ACCOUNTS = [
  { id: 41, name: 'Pinecrest Dental Group', tier: 'ENTERPRISE', domain: 'pinecrestdental.example', credit_balance_cents: 2500 },
  { id: 42, name: 'Harbor Street Bakery', tier: 'STANDARD', domain: 'harborstreetbakery.example', credit_balance_cents: 0 },
  { id: 43, name: 'Tidewater Cycles', tier: 'BUSINESS', domain: 'tidewatercycles.example', credit_balance_cents: 0 },
  { id: 44, name: 'Northwind Legal', tier: 'ENTERPRISE', domain: 'northwindlegal.example', credit_balance_cents: 0 },
  { id: 45, name: 'Maplewood Tutoring', tier: 'STANDARD', domain: 'maplewoodtutoring.example', credit_balance_cents: 0 },
];

export const CUSTOMERS = [
  { id: 61, email: 'ana@harborstreetbakery.example', display_name: 'Ana Ortiz', account_id: 42 },
  { id: 62, email: 'ben@pinecrestdental.example', display_name: 'Ben Okafor', account_id: 41 },
  { id: 63, email: 'chloe@tidewatercycles.example', display_name: 'Chloe Nguyen', account_id: 43 },
  { id: 64, email: 'dev@maplewoodtutoring.example', display_name: 'Dev Patel', account_id: 45 },
  { id: 65, email: 'erin@northwindlegal.example', display_name: 'Erin Walsh', account_id: 44 },
  { id: 66, email: 'farah@pinecrestdental.example', display_name: 'Farah Haddad', account_id: 41 },
];

/** Minutes to first response and to resolution, by tier and priority. The same numbers as lib/sla.as's fallback. */
export const SLA: Record<string, Record<string, [number, number]>> = {
  ENTERPRISE: { URGENT: [30, 240], HIGH: [60, 480], NORMAL: [240, 1440], LOW: [480, 2880] },
  BUSINESS: { URGENT: [60, 480], HIGH: [120, 960], NORMAL: [480, 2880], LOW: [1440, 5760] },
  STANDARD: { URGENT: [240, 1440], HIGH: [480, 2880], NORMAL: [1440, 4320], LOW: [2880, 10080] },
};

export const SLA_POLICIES = Object.entries(SLA).flatMap(([tier, byPriority], i) =>
  Object.entries(byPriority).map(([priority, [first, resolution]], j) => ({ id: 151 + i * 4 + j, tier, priority, first_response_minutes: first, resolution_minutes: resolution })),
);

export const ROUTING_RULES = [
  { id: 201, position: 10, match_field: 'TIER', match_value: 'ENTERPRISE', team_id: 11, active: true },
  { id: 202, position: 20, match_field: 'CATEGORY', match_value: 'BILLING', team_id: 12, active: true },
  { id: 203, position: 1000, match_field: 'ANY', match_value: null, team_id: 13, active: true },
];

export const MACROS = [
  { id: 231, title: 'Sync: first steps', active: true, body: 'Hi {{customer.first_name}},\n\nThanks for reaching out. Please open Settings > Sync on each device and choose "Sync now". If a note shows a conflict badge, open it and pick the version to keep; nothing is deleted, and the other version stays in the note history.\n\nLet me know how it goes.\n{{agent.first_name}}' },
  { id: 232, title: 'Password reset not arriving', active: true, body: 'Hi {{customer.first_name}},\n\nReset links can take a few minutes and sometimes land in spam. If nothing arrives within 15 minutes, ask your workspace admin at {{account.name}} to confirm the email address on your account, then try again.\n\n{{agent.first_name}}, {{company.name}} support' },
  { id: 233, title: 'Ask for more detail', active: true, body: 'Hi {{customer.first_name}},\n\nSo we can look into "{{ticket.subject}}", could you tell us which device and app version you are using, and roughly when it started?\n\nThanks,\n{{agent.first_name}}' },
  { id: 234, title: 'Solved: closing note', active: true, body: 'Hi {{customer.first_name}},\n\nI am marking ticket #{{ticket.id}} as solved. If anything else comes up, just reply and it will open again.\n\nThanks for choosing {{company.name}}.\n{{agent.first_name}}' },
  { id: 235, title: 'Old holiday hours (retired)', active: false, body: 'Our team is away for the holidays and will reply on the next business day.' },
];

export const SETTINGS = [
  { id: 261, setting_key: 'company_name', setting_value: 'Quillfeather', public: true, description: 'Your company\'s name, shown in the portal and in reply emails' },
  { id: 262, setting_key: 'product_name', setting_value: 'Quillfeather Notes', public: true, description: 'The product customers ask about' },
  { id: 263, setting_key: 'portal_welcome', setting_value: 'How can we help?', public: true, description: 'The heading on the portal\'s first screen' },
  { id: 264, setting_key: 'csat_question', setting_value: 'How did we do on this request?', public: true, description: 'The question customers see when rating a solved ticket' },
  { id: 265, setting_key: 'csat_thanks', setting_value: 'Thank you. Every rating is read by our support leads.', public: true, description: 'What customers see after rating' },
  { id: 266, setting_key: 'credit_approval_threshold_cents', setting_value: '10000', public: false, description: 'Credits above this many cents need a team lead\'s approval' },
  { id: 267, setting_key: 'sla_at_risk_percent', setting_value: '75', public: false, description: 'A ticket is At risk once this share of its SLA time has passed' },
  { id: 268, setting_key: 'support_team_name', setting_value: 'Quillfeather Support', public: true, description: 'What your support team is called; it signs reply emails and heads the portal' },
  { id: 269, setting_key: 'time_zone', setting_value: 'America/Los_Angeles', public: true, description: 'Your support team\'s time zone' },
  // The set-up guide is half done: the company and team are set, the portal's address and the support mailbox aren't.
  // So Alex Kim (the admin) lands in the guide at the portal address step; everyone else sees the desk.
  { id: 270, setting_key: 'setup_company', setting_value: 'DONE', public: false, description: 'Set-up guide: your company (DONE)' },
  { id: 271, setting_key: 'setup_team', setting_value: 'DONE', public: false, description: 'Set-up guide: team (DONE or SKIPPED)' },
];

/** Unread emails waiting in the demo support mailbox: one new conversation and one reply to Ana's ticket #1006. */
export const DEMO_EMAILS = [
  { id: 'gm-demo-1', threadId: 'thread-omar-1', from: 'Omar Reyes <omar@tidewatercycles.example>', subject: 'Invoice shows our old address', body: 'Hi team,\n\nOur March invoice still shows the old shop address. Can you update it to 18 Harbor Road? For verification, the card on file is 4242 4242 4242 4242.\n\nThanks,\nOmar' },
  { id: 'gm-demo-2', threadId: 'thread-ana-pdf', from: 'Ana Ortiz <ana@harborstreetbakery.example>', subject: 'Re: Can I export a notebook as PDF? [QF-1006]', body: 'That worked on my laptop, but on the iPad there is no Export option.\n\nOn Tue, Leo Martins wrote:\n> Hi Ana, yes: open the notebook, choose Share > Export, then PDF.' },
];

/** The same, for an empty tenant: a new email, then a reply in the same thread. */
export const FRESH_EMAILS = [
  { id: 'gm-new-1', threadId: 'thread-ana-1', from: 'Ana Ortiz <ana@harborstreetbakery.example>', subject: 'Notes not syncing to my tablet', body: 'Since yesterday the recipes notebook on my tablet is stuck on the Tuesday version. My laptop has the new notes.' },
  { id: 'gm-new-2', threadId: 'thread-ana-1', from: 'Ana Ortiz <ana@harborstreetbakery.example>', subject: 'Re: Notes not syncing to my tablet', body: 'Also: the tablet says it synced at 9:14 today, but the notes are still old.\n\nOn Wed, Ana Ortiz wrote:\n> Since yesterday the recipes notebook on my tablet is stuck.' },
];

export const ARTICLES = [
  { id: 101, title: 'Reset your password', category: 'Account', published: true, body: 'On the sign-in page, choose "Forgot password" and enter your work email. We send a reset link that works for 30 minutes. If it does not arrive, check your spam folder, then ask your workspace admin to confirm your email address.' },
  { id: 102, title: 'Notes are not syncing between devices', category: 'Sync', published: true, body: 'Sync needs the same account signed in on every device. Open Settings > Sync and choose "Sync now". If a note shows a conflict badge, open it and pick the version to keep. Notes are never deleted during sync; the other version stays in the note history.' },
  { id: 103, title: 'Restore a deleted note or notebook', category: 'Notes', published: true, body: 'Deleted notes and notebooks stay in Trash for 30 days. Open Trash from the sidebar, select what you deleted and choose "Restore". Workspace admins on the Business plan can restore for 90 days from Admin > Recovery.' },
  { id: 104, title: 'Change your plan or add seats', category: 'Billing', published: true, body: 'Workspace admins can change the plan or the number of seats in Admin > Billing. Upgrades and new seats apply right away and are prorated. Downgrades apply at the end of the billing period.' },
  { id: 105, title: 'Share a notebook with someone', category: 'Sharing', published: true, body: 'Open the notebook, choose "Share" and add people by email. Viewers can read and comment; editors can change notes. Anyone outside your workspace needs an invitation link from an admin, and you can make it read-only.' },
  { id: 106, title: 'Offline mode (draft)', category: 'Sync', published: false, body: 'Draft, not yet published: offline editing is coming to the desktop app. Notes edited offline sync the next time you connect.' },
];

interface SeedTicket {
  id: number;
  customer: number;
  subject: string;
  category: string;
  priority: string;
  status: string;
  team: number;
  assignee?: string;
  /** Minutes ago the ticket was opened. */
  age: number;
  /** Minutes after opening that staff first replied, and that it was solved. */
  respondedAfter?: number;
  solvedAfter?: number;
  /** The conversation after the opening message: [minutes after opening, who, visibility, text]. */
  thread: Array<[number, string, 'PUBLIC' | 'INTERNAL', string]>;
  opening: string;
  redacted?: number;
}

const T = (t: SeedTicket): SeedTicket => t;

export const TICKETS: SeedTicket[] = [
  T({ id: 1001, customer: 62, subject: 'Add five more seats', category: 'BILLING', priority: 'NORMAL', status: 'OPEN', team: 11, assignee: 'maya@quillfeather.example', age: 200, respondedAfter: 30,
    opening: 'We hired three hygienists and two front desk staff. How do we add them before Monday?',
    thread: [[30, 'maya@quillfeather.example', 'PUBLIC', 'Hi Ben, a workspace admin can add seats in Admin > Billing; they apply right away. Would you like me to add them for you?'], [45, 'maya@quillfeather.example', 'INTERNAL', 'Pinecrest is up for renewal next month. Loop in their account manager if they ask about pricing.']] }),
  T({ id: 1002, customer: 63, subject: 'Deleted the wrong notebook', category: 'OTHER', priority: 'URGENT', status: 'OPEN', team: 13, assignee: 'priya@quillfeather.example', age: 50,
    opening: 'I deleted our repair log notebook by mistake this morning. Can it be recovered? We need it today.', thread: [[20, 'priya@quillfeather.example', 'INTERNAL', 'Checked their Trash from the admin view: the notebook is there. Replying with restore steps next.']] }),
  T({ id: 1003, customer: 61, subject: 'Notes not syncing to my tablet', category: 'SYNC', priority: 'HIGH', status: 'NEW', team: 13, age: 600,
    opening: 'Since yesterday the recipes notebook on my tablet is stuck on the Tuesday version. My laptop has the new notes.', thread: [] }),
  T({ id: 1004, customer: 65, subject: 'Single sign-on fails for new hires', category: 'ACCOUNT', priority: 'URGENT', status: 'OPEN', team: 11, assignee: 'sam@quillfeather.example', age: 90,
    opening: 'Three associates who started this week get "account not found" when they sign in with SSO. Existing staff are fine.', thread: [[60, 'sam@quillfeather.example', 'INTERNAL', 'Looks like their identity provider sends a different email domain for new accounts. Asking engineering.']] }),
  T({ id: 1005, customer: 64, subject: 'Password reset email never arrives', category: 'ACCOUNT', priority: 'NORMAL', status: 'NEW', team: 13, age: 60,
    opening: 'I asked for a reset link three times and nothing came, not even in spam.', thread: [] }),
  T({ id: 1006, customer: 61, subject: 'Can I export a notebook as PDF?', category: 'OTHER', priority: 'LOW', status: 'WAITING', team: 13, assignee: 'leo@quillfeather.example', age: 3000, respondedAfter: 100,
    opening: 'I want to print our holiday menu notes for the kitchen.', thread: [[100, 'leo@quillfeather.example', 'PUBLIC', 'Hi Ana, yes: open the notebook, choose Share > Export, then PDF. Does that work on your computer?']] }),
  T({ id: 1007, customer: 62, subject: 'Sharing a notebook with our accountant', category: 'SHARING', priority: 'NORMAL', status: 'SOLVED', team: 11, assignee: 'maya@quillfeather.example', age: 7200, respondedAfter: 60, solvedAfter: 600,
    opening: 'Our accountant is outside the practice. What is the safest way to give her read-only access to one notebook?',
    thread: [[60, 'maya@quillfeather.example', 'PUBLIC', 'Hi Ben, an admin can send her an invitation link from the notebook\'s Share menu and make it read-only. I have also applied a small credit for the trouble with last week\'s outage.'], [540, '62', 'PUBLIC', 'That worked, thank you!'], [600, 'maya@quillfeather.example', 'PUBLIC', 'Glad to hear it. I will mark this as solved.']] }),
  T({ id: 1008, customer: 63, subject: 'Charged twice this month', category: 'BILLING', priority: 'HIGH', status: 'OPEN', team: 12, assignee: 'jordan@quillfeather.example', age: 100, respondedAfter: 45, redacted: 1,
    opening: 'Our card [card number removed] was charged twice on the 1st. Please refund the duplicate.',
    thread: [[45, 'jordan@quillfeather.example', 'PUBLIC', 'Hi Chloe, I can see the duplicate charge. I have asked for a credit for the full amount and will confirm once it is approved.'], [50, 'jordan@quillfeather.example', 'INTERNAL', 'Credit of 150.00 is over the approval threshold, so it is waiting for a team lead.']] }),
  T({ id: 1009, customer: 64, subject: 'Reminder notifications are late', category: 'SYNC', priority: 'NORMAL', status: 'SOLVED', team: 13, assignee: 'priya@quillfeather.example', age: 11520, respondedAfter: 2000, solvedAfter: 3000,
    opening: 'Reminders show up about an hour after the time I set.', thread: [[2000, 'priya@quillfeather.example', 'PUBLIC', 'Hi Dev, sorry for the wait. Battery saver was delaying the app; allowing background activity fixes it.'], [3000, 'priya@quillfeather.example', 'PUBLIC', 'Marking this as solved. Reply any time if it comes back.']] }),
  T({ id: 1010, customer: 65, subject: 'Audit log export for compliance', category: 'ACCOUNT', priority: 'NORMAL', status: 'SOLVED', team: 11, assignee: 'sam@quillfeather.example', age: 4320, respondedAfter: 100, solvedAfter: 900,
    opening: 'Our compliance team needs a year of workspace audit logs as CSV.', thread: [[100, 'sam@quillfeather.example', 'PUBLIC', 'Hi Erin, admins can export audit logs from Admin > Security > Audit log. Choose the date range and CSV.'], [900, 'sam@quillfeather.example', 'PUBLIC', 'Solved. Let me know if your auditors need anything else.']] }),
  T({ id: 1011, customer: 66, subject: 'Calendar integration question', category: 'OTHER', priority: 'LOW', status: 'NEW', team: 11, age: 30,
    opening: 'Does Quillfeather Notes link meeting notes to Google Calendar events?', thread: [] }),
  T({ id: 1012, customer: 63, subject: 'Offline mode on Android', category: 'SYNC', priority: 'NORMAL', status: 'SOLVED', team: 13, assignee: 'leo@quillfeather.example', age: 2880, respondedAfter: 200, solvedAfter: 1200,
    opening: 'Can my mechanics edit notes in the workshop where there is no signal?', thread: [[200, 'leo@quillfeather.example', 'PUBLIC', 'Hi Chloe, the Android app keeps recent notebooks available offline and syncs when you are back online. Pin a notebook to keep it offline.'], [1200, 'leo@quillfeather.example', 'PUBLIC', 'I will mark this as solved. Reply if you have any trouble.']] }),
];

export const CREDITS = [
  { id: 3001, account_id: 43, ticket_id: 1008, amount_cents: 15000, reason: 'Duplicate charge on the 1st of the month', status: 'PENDING', requested_by: 'jordan@quillfeather.example', requested_after: 48 },
  { id: 3002, account_id: 41, ticket_id: 1007, amount_cents: 2500, reason: 'Goodwill credit for last week\'s sync outage', status: 'APPLIED', requested_by: 'maya@quillfeather.example', requested_after: 60 },
];

export const RATINGS = [
  { id: 4001, ticket_id: 1007, customer_id: 62, score: 5, comment: 'Quick and clear, thanks Maya.' },
  { id: 4002, ticket_id: 1009, customer_id: 64, score: 2, comment: 'Took two days to hear back.' },
  { id: 4003, ticket_id: 1010, customer_id: 65, score: 4, comment: '' },
];
