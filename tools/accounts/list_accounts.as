// Every account with its tier and how many tickets it has open and breached.
main(function () {
  const people = {};
  Db.all('Customers', []).forEach(function (c) { people[c.account_id] = (people[c.account_id] || 0) + 1; });
  const open = {};
  const breached = {};
  Db.all('Tickets', [Db.ne('status', 'SOLVED')]).forEach(function (t) {
    open[t.account_id] = (open[t.account_id] || 0) + 1;
    if (t.sla_state === 'BREACHED') breached[t.account_id] = (breached[t.account_id] || 0) + 1;
  });
  return {
    accounts: Db.all('Accounts', []).map(function (a) {
      return { id: a.id, name: a.name, tier: a.tier, domain: a.domain || '', people: people[a.id] || 0, openTickets: open[a.id] || 0, breachedTickets: breached[a.id] || 0 };
    }),
  };
});
