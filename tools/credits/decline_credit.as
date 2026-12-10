// A team lead declines a pending credit. Nothing is applied to the account.
main(function (who) {
  const credit = Db.get('CreditRequests', Input.int('creditId', { required: true, label: 'Credit' }), 'credit request');
  if (credit.status !== 'PENDING') fail('ALREADY_DECIDED', 'This credit was already ' + Labels.word(credit.status).toLowerCase() + '.');
  const note = Input.text('note', { required: true, max: 300, label: 'Reason' });
  Db.update('CreditRequests', credit.id, { status: 'DECLINED', decided_by: who.email, decided_at: Dates.now(), decision_note: note });
  Audit.record(who, {
    ticketId: credit.ticket_id || 0, entity: 'CREDIT', entityId: credit.id, action: 'credit_declined',
    summary: who.name + ' declined a credit of ' + (credit.amount_cents / 100).toFixed(2) + ': ' + note,
    before: { status: 'PENDING' }, after: { status: 'DECLINED' },
  });
  return { id: credit.id, status: 'DECLINED' };
});
