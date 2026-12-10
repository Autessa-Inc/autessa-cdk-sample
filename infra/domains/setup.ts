// The set-up guide. Deploys don't write rows, so the first admin starts the desk once from the staff desk, and the guide
// then walks admins through the company profile, the team, the portal's address and the support mailbox. Its state is
// data in Settings, so it can be left and picked up again, and reopened later from Settings.
import { ADMIN, inDomain, opt, req } from './_shared';

export const tools = inDomain('setup', [
  {
    name: 'set_up_help_desk',
    description: 'Run once in a new tenant by the first admin (the stage\'s firstAdminEmail): adds them as an admin, a Support team, the default SLA policies, a catch-all routing rule and the default settings. It does nothing once anyone is on the desk.',
    roles: ['member', 'admin'],
    returns: 'what was created.',
    reads: ['Teams', 'SlaPolicies', 'RoutingRules', 'Settings'],
    inserts: ['StaffMembers', 'Teams', 'SlaPolicies', 'RoutingRules', 'Settings', 'AuditEvents'],
    libs: ['settings', 'sla', 'audit'],
    constants: { FIRST_ADMIN_EMAIL: 'firstAdminEmail' },
  },
  {
    name: 'get_setup_status',
    description: 'Where the set-up guide stands: each step\'s state, the company profile, how many people and teams are on the desk, the portal\'s address and the support mailbox. For someone not on the desk yet, only whether they may start the desk.',
    roles: ['member', 'admin'],
    returns: 'onDesk and canSetUp; for admins also steps, completedAt, company, team, portal, mailbox and links (where to connect a mailbox in Autessa).',
    reads: ['Settings', 'Teams'],
    libs: ['settings', 'setup'],
    constants: { FIRST_ADMIN_EMAIL: 'firstAdminEmail', AUTESSA_WEB_ADDRESS: 'autessaWebAddress' },
  },
  {
    name: 'save_company_profile',
    description: 'Save the company profile from the set-up guide\'s first step: names, logo, brand color, time zone, business hours and the ticket reference letters. The portal uses the names, logo, color and hours.',
    roles: ADMIN,
    args: {
      companyName: req('string', 'Your company\'s name'),
      supportTeamName: req('string', 'What your support team is called'),
      logoUrl: opt('string', 'A link to your logo, starting with https://'),
      brandColor: req('string', 'A color such as #4f46e5'),
      timeZone: req('string', 'A time zone such as America/New_York'),
      businessDays: req('string', 'The days your team works, such as MON,TUE,WED,THU,FRI'),
      businessHoursStart: req('string', 'Opening time, such as 09:00'),
      businessHoursEnd: req('string', 'Closing time, such as 17:00'),
      ticketPrefix: opt('string', '2 to 5 letters before ticket numbers in email subjects (default QF)'),
    },
    returns: 'the saved profile.',
    reads: ['Settings'],
    inserts: ['Settings', 'AuditEvents'],
    updates: ['Settings'],
    libs: ['settings', 'audit', 'setup'],
  },
  {
    name: 'set_setup_step',
    description: 'Record that a set-up step is done or skipped (the team step, or skipping the portal address or support email), or reopen it.',
    roles: ADMIN,
    args: { step: req('string', 'TEAM, PORTAL or EMAIL'), state: req('string', 'DONE, SKIPPED or TODO') },
    returns: 'the step\'s new state.',
    reads: ['Settings'],
    inserts: ['Settings', 'AuditEvents'],
    updates: ['Settings'],
    libs: ['settings', 'audit', 'setup'],
  },
  {
    name: 'finish_setup',
    description: 'Finish the set-up guide. The company profile must be saved first; the other steps can be done later from Settings.',
    roles: ADMIN,
    returns: 'when set-up was finished, and the steps left to do.',
    reads: ['Settings'],
    inserts: ['Settings', 'AuditEvents'],
    updates: ['Settings'],
    libs: ['settings', 'audit', 'setup'],
  },
]);
