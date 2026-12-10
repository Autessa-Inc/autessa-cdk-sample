// Sample data and sign-ins for `npx autessa-cdk dev`. The bar at the top of each app switches who you are: an agent,
// a team lead, the admin, or a customer from one of several accounts.
//
// Two ways to run it:
// - `npx autessa-cdk dev`: the demo desk, full of sample data, with the set-up guide half done. Alex Kim (the admin)
//   lands in the guide at the portal address step; agents and leads see the desk.
// - `HELPDESK_EMPTY_TENANT=1 npx autessa-cdk dev`: a brand-new tenant, as right after the first deploy. Sign in as
//   the first admin, set the desk up and walk the whole guide.
// Either way, Autessa's domain and mailbox services are stood in for by seed/platform-stubs.ts.
import type { DevSeed, Harness } from '@autessa/cdk';
import { ACCOUNTS, ARTICLES, AUTOMATION_EMAIL, CREDITS, CUSTOMERS, DEMO_EMAILS, FRESH_EMAILS, MACROS, RATINGS, ROUTING_RULES, SETTINGS, SLA, SLA_POLICIES, STAFF, TEAMS, TICKETS } from './seed/data';
import { stubMailboxes, stubPortalDomains } from './seed/platform-stubs';
import { triageStub } from './seed/triage-stub';

const EMPTY_TENANT = process.env['HELPDESK_EMPTY_TENANT'] === '1';

/** A brand-new tenant: no rows at all. The first admin (the stage's firstAdminEmail) starts the desk from the staff desk. */
function emptyTenant(h: Harness, firstAdmin: string) {
  stubMailboxes(h, FRESH_EMAILS);
  // On the platform, triggers run as the deploying user. Here that is the first admin, the only person on a new desk.
  h.backend.triggerAs = { role: 'Staff', user: { id: 'first-admin', email: firstAdmin } };
  return {
    actors: [
      { id: 'first-admin', label: `You, the first admin (${firstAdmin})`, group: 'Staff', as: { role: 'Staff', user: { id: 'first-admin', email: firstAdmin } } },
      { id: 'colleague', label: 'A colleague who is not on the desk yet', group: 'Staff', as: { role: 'Staff', user: { id: 'colleague', email: 'colleague@quillfeather.example' } } },
      { id: 'visitor', label: 'Not signed in', group: 'Other', as: { anonymous: true } },
    ],
  };
}

const iso = (ms: number): string => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
const ROLE_LABEL: Record<string, string> = { AGENT: 'Agent', LEAD: 'Team lead', ADMIN: 'Admin' };

const seed: DevSeed = (h) => {
  const vars = h.backend.variableValues();
  stubPortalDomains(h, `https://apps.autessa.example/${String(vars['portalSlug'] ?? 'quillfeather-support')}`);
  // With no key, the Triage agent answers from this stand-in, which reads the same articles. With a key
  // (AUTESSA_API_KEY: a developer key made by a company admin, or an API key with "Run agents locally"),
  // dev runs the agent on Autessa's models instead.
  h.agent((request: { message?: unknown }) => triageStub(h.table('Articles').rows({ published: true }), String(request['message'] ?? '')), { agent: 'Triage' });
  if (EMPTY_TENANT) return emptyTenant(h, String(vars['firstAdminEmail'] || 'admin@quillfeather.example').toLowerCase());

  const now = Date.parse(h.clock.now());
  const staffName = (email: string): string => STAFF.find((s) => s.email === email)?.name ?? email;
  const customer = (id: number) => CUSTOMERS.find((c) => c.id === id)!;
  const account = (id: number) => ACCOUNTS.find((a) => a.id === id)!;
  const team = (id: number) => TEAMS.find((t) => t.id === id)!;

  h.table('Teams').seed(...TEAMS);
  h.table('StaffMembers').seed(...STAFF);
  h.table('Accounts').seed(...ACCOUNTS);
  h.table('Customers').seed(...CUSTOMERS);
  h.table('SlaPolicies').seed(...SLA_POLICIES);
  h.table('RoutingRules').seed(...ROUTING_RULES);
  h.table('Macros').seed(...MACROS);
  h.table('Settings').seed(...SETTINGS);
  h.table('Articles').seed(...ARTICLES);

  let messageId = 2001;
  let auditId = 5001;
  const messages: Array<Record<string, unknown>> = [];
  const audit: Array<Record<string, unknown>> = [];
  const event = (at: string, ticketId: number, action: string, actor: string, role: string, summary: string, entity = 'TICKET', entityId = ticketId): void => {
    audit.push({ id: auditId++, ticket_id: ticketId, entity, entity_id: entityId, action, actor_email: actor, actor_role: role, summary, happened_at: at });
  };

  const tickets = TICKETS.map((t) => {
    const c = customer(t.customer);
    const a = account(c.account_id);
    const [first, resolution] = SLA[a.tier]![t.priority]!;
    const openedMs = now - t.age * 60000;
    const at = (after: number): string => iso(openedMs + after * 60000);
    const opened = iso(openedMs);

    messages.push({ id: messageId++, ticket_id: t.id, customer_id: c.id, visibility: 'PUBLIC', author_kind: 'CUSTOMER', author_name: c.display_name, body: t.opening, redacted_count: t.redacted ?? 0, sent_at: opened });
    event(opened, t.id, 'ticket_created', c.email, 'customer', `${c.display_name} opened the ticket in the portal.`);
    const where = t.assignee ? ` and assigned to ${staffName(t.assignee)}` : ', waiting for someone to take it';
    event(opened, t.id, 'ticket_routed', AUTOMATION_EMAIL, 'automation', `Routed to ${team(t.team).name}${where}. SLA targets from the ${a.tier.charAt(0) + a.tier.slice(1).toLowerCase()} tier at ${t.priority.charAt(0) + t.priority.slice(1).toLowerCase()} priority.`);
    let last = opened;
    for (const [after, who, visibility, body] of t.thread) {
      const fromCustomer = /^\d+$/.test(who);
      messages.push({
        id: messageId++, ticket_id: t.id, customer_id: c.id, visibility, author_kind: fromCustomer ? 'CUSTOMER' : 'STAFF',
        author_email: fromCustomer ? null : who, author_name: fromCustomer ? c.display_name : staffName(who), body, redacted_count: 0, sent_at: at(after),
      });
      last = at(after);
      if (!fromCustomer) event(at(after), t.id, visibility === 'INTERNAL' ? 'note_added' : 'replied', who, STAFF.find((s) => s.email === who)?.staff_role.toLowerCase() ?? 'agent', visibility === 'INTERNAL' ? `${staffName(who)} added an internal note.` : `${staffName(who)} replied to the customer.`);
    }
    if (t.solvedAfter !== undefined) event(at(t.solvedAfter), t.id, 'status_changed', t.assignee!, 'agent', `${staffName(t.assignee!)} changed the status from Open to Solved.`);

    return {
      id: t.id, customer_id: c.id, account_id: a.id, subject: t.subject, category: t.category, status: t.status, priority: t.priority, channel: 'PORTAL',
      team_id: t.team, assignee_email: t.assignee ?? null, opened_at: opened, last_message_at: last,
      first_response_due: at(first), resolution_due: at(resolution),
      first_responded_at: t.respondedAfter !== undefined ? at(t.respondedAfter) : null, resolved_at: t.solvedAfter !== undefined ? at(t.solvedAfter) : null,
      sla_state: 'ON_TRACK',
    };
  });

  const credits = CREDITS.map(({ requested_after, ...cr }) => {
    const t = tickets.find((x) => x.id === cr.ticket_id)!;
    const requestedAt = iso(Date.parse(t.opened_at) + requested_after * 60000);
    const applied = cr.status === 'APPLIED';
    const money = (cr.amount_cents / 100).toFixed(2);
    event(requestedAt, cr.ticket_id, applied ? 'credit_applied' : 'credit_requested', cr.requested_by, 'agent',
      applied ? `${staffName(cr.requested_by)} applied a credit of ${money} to ${account(cr.account_id).name} (within the approval threshold).` : `${staffName(cr.requested_by)} asked for a credit of ${money} for ${account(cr.account_id).name}; it needs a team lead's approval.`, 'CREDIT', cr.id);
    return { ...cr, requested_at: requestedAt, decided_by: applied ? cr.requested_by : null, decided_at: applied ? requestedAt : null, decision_note: applied ? 'Under the approval threshold' : null };
  });

  h.table('Tickets').seed(...tickets);
  h.table('Messages').seed(...messages);
  h.table('CreditRequests').seed(...credits);
  h.table('CsatRatings').seed(...RATINGS.map((r) => ({ ...r, rated_at: iso(Date.parse(tickets.find((t) => t.id === r.ticket_id)!.resolved_at!) + 30 * 60000) })));
  h.table('AuditEvents').seed(...audit.sort((x, y) => String(x['happened_at']).localeCompare(String(y['happened_at']))));

  // Bring SLA states up to date the way the five-minute schedule does, as the user schedules run as.
  h.run('refresh_sla_states', {}, { as: { role: 'Staff', user: { id: 'automation', email: AUTOMATION_EMAIL } } });

  // The demo support mailbox has two unread emails; Check for new emails now (set-up guide, step 4) reads them.
  stubMailboxes(h, DEMO_EMAILS);

  const staffActors = STAFF.filter((s) => s.staff_role !== 'AUTOMATION').map((s) => ({
    id: s.email.split('@')[0]!,
    label: `${s.name} (${ROLE_LABEL[s.staff_role]}, ${team(s.team_id!).name})`,
    group: 'Staff',
    as: { role: 'Staff', user: { id: `staff-${s.id}`, email: s.email } },
  }));
  return {
    actors: [
      ...staffActors,
      ...CUSTOMERS.map((c) => ({
        id: `customer-${c.id}`,
        label: `${c.display_name}, ${account(c.account_id).name} (${account(c.account_id).tier.toLowerCase()})`,
        group: 'Customers',
        as: { role: 'Customer', appUserEmail: c.email, appUserId: c.id, user: { id: `customer-${c.id}`, email: c.email } },
      })),
      { id: 'visitor', label: 'Not signed in', group: 'Other', as: { anonymous: true } },
    ],
  };
};

export default seed;
