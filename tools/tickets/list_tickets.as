// The tickets the caller may work, for the staff desk's queues. Admins see every team; agents and leads see their own.
// The desk sorts and filters these into My tickets, My team, Unassigned, At risk and Breached.
main(function (who) {
  const rows = Who.isAdmin(who) ? Db.all('Tickets', [], { newestFirst: true }) : (who.teamId ? Db.all('Tickets', [Db.eq('team_id', who.teamId)], { newestFirst: true }) : []);
  const ctx = Tickets.context();
  return {
    me: { email: who.email, name: who.name, role: who.role, teamId: who.teamId || null },
    tickets: rows.map(function (t) { return Tickets.view(t, ctx); }),
  };
});
