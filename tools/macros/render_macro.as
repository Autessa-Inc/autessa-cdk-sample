// A saved reply filled in for one ticket, ready for the reply box. The agent can still edit it before sending.
main(function (who) {
  const t = Scope.ticket(who, Input.int('ticketId', { required: true, label: 'Ticket' }));
  const m = Db.one('Macros', [Db.eq('id', Input.int('macroId', { required: true, label: 'Saved reply' })), Db.eq('active', true)]);
  if (!m) fail('NOT_FOUND', 'We could not find that saved reply.');
  const customer = Db.one('Customers', [Db.eq('id', t.customer_id)]);
  const account = t.account_id ? Db.one('Accounts', [Db.eq('id', t.account_id)]) : null;
  return { macroId: m.id, title: m.title, text: Macros.render(m.body, Macros.values(t, customer, account, who)) };
});
