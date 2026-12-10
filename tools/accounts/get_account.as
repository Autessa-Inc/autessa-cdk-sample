// One account: its people, the tickets the caller may work, SLA attainment over the last 90 days, and credits.
main(function (who) {
  const a = Db.get('Accounts', Input.int('accountId', { required: true, label: 'Account' }), 'account');
  const ctx = Tickets.context();
  const all = Db.all('Tickets', [Db.eq('account_id', a.id)], { newestFirst: true });
  const since = Dates.daysAgo(90);
  const solved = all.filter(function (t) { return t.status === 'SOLVED' && t.resolved_at && t.resolved_at >= since; });
  const met = solved.filter(function (t) { return Sla.met(t); }).length;
  const credits = Db.all('CreditRequests', [Db.eq('account_id', a.id)], { newestFirst: true });
  return {
    account: { id: a.id, name: a.name, tier: a.tier, domain: a.domain || '', creditBalanceCents: a.credit_balance_cents || 0 },
    people: Db.all('Customers', [Db.eq('account_id', a.id)]).map(function (c) { return { id: c.id, name: c.display_name || c.email, email: c.email }; }),
    tickets: Scope.filter(who, all).map(function (t) { return Tickets.view(t, ctx); }),
    hiddenTickets: all.length - Scope.filter(who, all).length,
    sla: { periodDays: 90, solved: solved.length, met: met, percent: solved.length ? Math.round((met * 1000) / solved.length) / 10 : null, openBreached: all.filter(function (t) { return t.status !== 'SOLVED' && t.sla_state === 'BREACHED'; }).length },
    credits: credits.map(function (c) {
      return { id: c.id, amountCents: c.amount_cents, reason: c.reason, status: c.status, requestedBy: c.requested_by, requestedAt: c.requested_at, decidedBy: c.decided_by || null, decidedAt: c.decided_at || null, note: c.decision_note || '' };
    }),
  };
});
