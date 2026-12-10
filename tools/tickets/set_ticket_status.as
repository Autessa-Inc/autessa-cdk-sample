// Change a ticket's status. Solving stops the SLA clock; reopening starts it again.
main(function (who) {
  const t = Scope.ticket(who, Input.int('ticketId', { required: true, label: 'Ticket' }));
  const status = Input.text('status', { required: true, oneOf: STATUSES, label: 'Status' });
  if (status === t.status) return { id: t.id, status: t.status, slaState: t.sla_state };
  const c = Tickets.change(t, { status: status });
  Audit.record(who, { ticketId: t.id, action: 'status_changed', summary: who.name + ' changed the status from ' + Labels.status(t.status) + ' to ' + Labels.status(status) + '.', before: c.before, after: c.after });
  return { id: t.id, status: status, slaState: c.after.sla_state || t.sla_state };
});
