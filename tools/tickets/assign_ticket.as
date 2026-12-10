// Give a ticket to someone on its team. Agents can only take it themselves; leads and admins can give it to anyone on
// the ticket's team. A new ticket opens once someone has it.
main(function (who) {
  const t = Scope.ticket(who, Input.int('ticketId', { required: true, label: 'Ticket' }));
  const email = Input.email('assigneeEmail', { label: 'Assignee' }) || who.email;
  if (email !== who.email && who.role === 'agent') fail('NOT_ALLOWED', 'Agents can take a ticket themselves. Ask a team lead to give it to someone else.');
  const person = Db.one('StaffMembers', [Db.eq('email', email), Db.eq('active', true)]);
  if (!person || person.staff_role === 'AUTOMATION') fail('NOT_FOUND', 'We could not find that person on the help desk.');
  if (person.team_id !== t.team_id) fail('NOT_ALLOWED', person.name + ' is not on this ticket\'s team. Move the ticket to their team first.');
  if (t.assignee_email === email) return { id: t.id, assignee: { email: email, name: person.name }, status: t.status };
  const changes = { assignee_email: email };
  if (t.status === 'NEW') changes.status = 'OPEN';
  const c = Tickets.change(t, changes);
  const summary = email === who.email ? who.name + ' took the ticket.' : who.name + ' gave the ticket to ' + person.name + '.';
  Audit.record(who, { ticketId: t.id, action: 'assignee_changed', summary: summary, before: c.before, after: c.after });
  return { id: t.id, assignee: { email: email, name: person.name }, status: changes.status || t.status };
});
