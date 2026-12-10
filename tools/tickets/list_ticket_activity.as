// The ticket's audit trail, oldest first, for the activity timeline.
main(function (who) {
  const t = Scope.ticket(who, Input.int('ticketId', { required: true, label: 'Ticket' }));
  const events = Db.all('AuditEvents', [Db.eq('ticket_id', t.id)]);
  return {
    events: events.map(function (e) {
      return { id: e.id, action: e.action, summary: e.summary, actorEmail: e.actor_email, actorRole: e.actor_role, at: Dates.of(e, 'happened_at') };
    }),
  };
});
