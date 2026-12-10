// Tickets: who may work which ticket, and how a ticket looks to the staff desk.
const Scope = {
  // Admins work every ticket. Agents and team leads work their own team's tickets.
  canWork(who, t) { return Who.isAdmin(who) || (!!who.teamId && t.team_id === who.teamId); },
  /** The ticket, if the caller may work it. */
  ticket(who, id) {
    const t = Db.get('Tickets', id, 'ticket');
    if (!Scope.canWork(who, t)) fail('NOT_ALLOWED', 'Ticket #' + id + ' belongs to another team. Ask a team lead to move it to your team.');
    return t;
  },
  /** Only the rows the caller may work. */
  filter(who, rows) { return rows.filter(function (t) { return Scope.canWork(who, t); }); },
};

const Tickets = {
  /** The SLA state after applying `changes` to `t`. */
  slaAfter(t, changes) { return Sla.stateOf(Object.assign({}, t, changes)); },

  /** Applies changes, keeps sla_state current, and returns the fields that changed with their old values. */
  change(t, changes) {
    const next = Object.assign({}, changes);
    if (next.status && next.status !== t.status) {
      if (next.status === 'SOLVED') next.resolved_at = Dates.now();
      else if (t.status === 'SOLVED') next.resolved_at = null;
    }
    next.sla_state = Tickets.slaAfter(t, next);
    const before = {};
    const after = {};
    Object.keys(next).forEach(function (k) {
      if ((t[k] === undefined ? null : t[k]) !== next[k]) { before[k] = t[k] === undefined ? null : t[k]; after[k] = next[k]; }
    });
    if (Object.keys(after).length) Db.update('Tickets', t.id, after);
    return { before: before, after: after };
  },

  person(staffByEmail, email) {
    if (!email) return null;
    const s = staffByEmail[email];
    return { email: email, name: s ? s.name : email };
  },

  /** The ticket as the staff desk shows it. ctx holds id maps of customers, accounts, teams and staff by email. */
  view(t, ctx) {
    const c = ctx.customers[t.customer_id];
    const a = ctx.accounts[t.account_id];
    const team = ctx.teams[t.team_id];
    return {
      id: t.id, subject: t.subject, category: t.category, status: t.status, priority: t.priority, channel: t.channel || 'PORTAL',
      team: team ? { id: team.id, name: team.name } : null,
      assignee: Tickets.person(ctx.staffByEmail, t.assignee_email),
      customer: c ? { id: c.id, name: c.display_name || c.email, email: c.email } : null,
      account: a ? { id: a.id, name: a.name, tier: a.tier } : null,
      openedAt: Dates.of(t, 'opened_at'), updatedAt: t.updated_at ? Dates.iso(Dates.ms(t.updated_at)) : null, lastMessageAt: t.last_message_at || null,
      firstResponseDue: t.first_response_due || null, resolutionDue: t.resolution_due || null,
      firstRespondedAt: t.first_responded_at || null, resolvedAt: t.resolved_at || null,
      slaState: t.status === 'SOLVED' ? (Sla.met(t) ? 'ON_TRACK' : 'BREACHED') : (t.sla_state || 'ON_TRACK'),
    };
  },

  /** Id maps for view(). Each table is read once. */
  context() {
    const staffByEmail = {};
    Db.all('StaffMembers', []).forEach(function (s) { staffByEmail[s.email] = s; });
    return { customers: Db.byId('Customers'), accounts: Db.byId('Accounts'), teams: Db.byId('Teams'), staffByEmail: staffByEmail };
  },
};
