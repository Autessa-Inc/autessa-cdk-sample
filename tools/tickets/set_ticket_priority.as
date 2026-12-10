// Change a ticket's priority. The SLA due times are worked out again from the policy for the account's tier and the
// new priority, counted from when the ticket was opened.
main(function (who) {
  const t = Scope.ticket(who, Input.int('ticketId', { required: true, label: 'Ticket' }));
  const priority = Input.text('priority', { required: true, oneOf: PRIORITIES, label: 'Priority' });
  if (priority === t.priority) return { id: t.id, priority: priority, firstResponseDue: t.first_response_due, resolutionDue: t.resolution_due, slaState: t.sla_state };
  const account = t.account_id ? Db.one('Accounts', [Db.eq('id', t.account_id)]) : null;
  const dues = Sla.dues(Dates.of(t, 'opened_at'), Sla.policy(account ? account.tier : null, priority));
  const c = Tickets.change(t, Object.assign({ priority: priority }, dues));
  Audit.record(who, { ticketId: t.id, action: 'priority_changed', summary: who.name + ' changed the priority from ' + Labels.word(t.priority) + ' to ' + Labels.word(priority) + '; SLA targets were updated.', before: c.before, after: c.after });
  return { id: t.id, priority: priority, firstResponseDue: dues.first_response_due, resolutionDue: dues.resolution_due, slaState: c.after.sla_state || t.sla_state };
});
