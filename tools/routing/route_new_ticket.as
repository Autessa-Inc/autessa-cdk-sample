// Runs when a ticket is added (trigger OnTicketCreated). Sets the SLA due times from the account's tier and the
// ticket's priority, picks the team from the routing rules, and gives the ticket to whoever in that team has waited
// longest for one. A ticket that already has a team is left alone, so running it twice changes nothing.
main(function (who) {
  const t = Db.get('Tickets', Input.int('ticketId', { required: true, label: 'Ticket' }), 'ticket');
  if (t.team_id) return { id: t.id, alreadyRouted: true };
  const account = t.account_id ? Db.one('Accounts', [Db.eq('id', t.account_id)]) : null;
  const opened = Dates.of(t, 'opened_at');
  const dues = Sla.dues(opened, Sla.policy(account ? account.tier : null, t.priority));
  const pick = Routing.teamFor(t, account);
  const changes = Object.assign({ opened_at: opened }, dues);
  let person = null;
  if (pick.team) {
    changes.team_id = pick.team.id;
    person = Routing.nextInTeam(pick.team.id);
    if (person) {
      changes.assignee_email = person.email;
      changes.status = 'OPEN';
      Db.update('StaffMembers', person.id, { last_assigned_at: Dates.now() });
    }
  }
  const c = Tickets.change(t, changes);

  if (t.channel !== 'STAFF') {
    const customer = Db.one('Customers', [Db.eq('id', t.customer_id)]);
    const name = customer ? customer.display_name || customer.email : 'The customer';
    Audit.record({ email: customer ? customer.email : 'customer', role: 'customer' }, { ticketId: t.id, action: 'ticket_created', summary: name + (t.channel === 'EMAIL' ? ' emailed support, which opened the ticket.' : ' opened the ticket in the portal.'), after: { status: t.status, priority: t.priority, category: t.category, channel: t.channel || 'PORTAL' } });
  }
  const where = pick.team ? 'Routed to ' + pick.team.name + (person ? ' and assigned to ' + person.name : ', waiting for someone to take it') : 'No routing rule matched; the ticket waits for an admin';
  const tier = Labels.word(account ? account.tier : 'STANDARD');
  Audit.record(who, { ticketId: t.id, action: 'ticket_routed', summary: where + '. SLA targets from the ' + tier + ' tier at ' + Labels.word(t.priority) + ' priority.', before: c.before, after: c.after });
  return { id: t.id, team: pick.team ? { id: pick.team.id, name: pick.team.name } : null, assignee: person ? { email: person.email, name: person.name } : null, firstResponseDue: dues.first_response_due, resolutionDue: dues.resolution_due };
});
