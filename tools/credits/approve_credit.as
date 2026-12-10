// A team lead approves a pending credit, which applies it to the account. Nobody approves their own request.
main(function (who) {
  const credit = Db.get('CreditRequests', Input.int('creditId', { required: true, label: 'Credit' }), 'credit request');
  if (credit.status !== 'PENDING') fail('ALREADY_DECIDED', 'This credit was already ' + Labels.word(credit.status).toLowerCase() + '.');
  if (credit.requested_by === who.email) fail('OWN_REQUEST', 'You asked for this credit, so another team lead needs to approve it.');
  const note = Input.text('note', { max: 300, label: 'Note' });
  const account = Db.get('Accounts', credit.account_id, 'account');
  const now = Dates.now();
  Db.update('CreditRequests', credit.id, { status: 'APPLIED', decided_by: who.email, decided_at: now, decision_note: note });
  const before = account.credit_balance_cents || 0;
  Db.update('Accounts', account.id, { credit_balance_cents: before + credit.amount_cents });
  Audit.record(who, {
    ticketId: credit.ticket_id || 0, entity: 'CREDIT', entityId: credit.id, action: 'credit_approved',
    summary: who.name + ' approved a credit of ' + (credit.amount_cents / 100).toFixed(2) + ' for ' + account.name + ' requested by ' + credit.requested_by + '.',
    before: { status: 'PENDING', credit_balance_cents: before }, after: { status: 'APPLIED', credit_balance_cents: before + credit.amount_cents },
  });
  return { id: credit.id, status: 'APPLIED', creditBalanceCents: before + credit.amount_cents };
});
