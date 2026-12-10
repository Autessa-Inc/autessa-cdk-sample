// Credits waiting for a team lead, oldest first.
main(function (who) {
  const accounts = Db.byId('Accounts');
  return {
    credits: Db.all('CreditRequests', [Db.eq('status', 'PENDING')]).map(function (c) {
      const a = accounts[c.account_id];
      return {
        id: c.id, account: a ? { id: a.id, name: a.name, tier: a.tier } : null, ticketId: c.ticket_id || null, amountCents: c.amount_cents, reason: c.reason,
        requestedBy: c.requested_by, requestedAt: c.requested_at, yours: c.requested_by === who.email,
      };
    }),
  };
});
