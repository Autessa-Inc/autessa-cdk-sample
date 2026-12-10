// Credit an account. At or under the approval threshold (setting credit_approval_threshold_cents) it applies now;
// above it, it waits for a team lead, who approves or declines it with approve_credit or decline_credit.
main(function (who) {
  const accountId = Input.int('accountId', { required: true, label: 'Account' });
  const amount = Input.int('amountCents', { required: true, min: 1, max: 100000000, label: 'Amount' });
  const reason = Input.text('reason', { required: true, max: 1000, label: 'Reason' });
  const ticketId = Input.int('ticketId', { label: 'Ticket' });
  if (ticketId) Scope.ticket(who, ticketId);
  const account = Db.get('Accounts', accountId, 'account');
  const threshold = Settings.int('credit_approval_threshold_cents');
  const now = Dates.now();
  const applies = amount <= threshold;
  const credit = Db.insert('CreditRequests', {
    account_id: account.id, ticket_id: ticketId || null, amount_cents: amount, reason: reason,
    status: applies ? 'APPLIED' : 'PENDING', requested_by: who.email, requested_at: now,
    decided_by: applies ? who.email : null, decided_at: applies ? now : null, decision_note: applies ? 'Under the approval threshold' : null,
  });
  const money = (amount / 100).toFixed(2);
  if (applies) {
    const before = account.credit_balance_cents || 0;
    Db.update('Accounts', account.id, { credit_balance_cents: before + amount });
    Audit.record(who, { ticketId: ticketId || 0, entity: 'CREDIT', entityId: credit.id, action: 'credit_applied', summary: who.name + ' applied a credit of ' + money + ' to ' + account.name + ' (within the approval threshold).', before: { credit_balance_cents: before }, after: { credit_balance_cents: before + amount, status: 'APPLIED' } });
  } else {
    Audit.record(who, { ticketId: ticketId || 0, entity: 'CREDIT', entityId: credit.id, action: 'credit_requested', summary: who.name + ' asked for a credit of ' + money + ' for ' + account.name + '; it needs a team lead\'s approval.', after: { status: 'PENDING', amount_cents: amount } });
  }
  return { id: credit.id, status: applies ? 'APPLIED' : 'PENDING', amountCents: amount, thresholdCents: threshold, needsApproval: !applies };
});
