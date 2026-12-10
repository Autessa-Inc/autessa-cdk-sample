// Hand a ticket to another team. A lead moves tickets out of their own team; an admin moves any ticket.
// The ticket leaves its assignee and waits in the new team's Unassigned queue.
main(function (who) {
  const t = Scope.ticket(who, Input.int('ticketId', { required: true, label: 'Ticket' }));
  const team = Db.one('Teams', [Db.eq('id', Input.int('teamId', { required: true, label: 'Team' })), Db.eq('active', true)]);
  if (!team) fail('NOT_FOUND', 'We could not find that team.');
  if (team.id === t.team_id) return { id: t.id, team: { id: team.id, name: team.name } };
  const from = t.team_id ? Db.one('Teams', [Db.eq('id', t.team_id)]) : null;
  const c = Tickets.change(t, { team_id: team.id, assignee_email: null });
  Audit.record(who, { ticketId: t.id, action: 'team_changed', summary: who.name + ' moved the ticket from ' + (from ? from.name : 'no team') + ' to ' + team.name + '.', before: c.before, after: c.after });
  return { id: t.id, team: { id: team.id, name: team.name } };
});
