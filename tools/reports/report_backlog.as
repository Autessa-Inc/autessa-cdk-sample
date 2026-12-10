// Unsolved tickets right now, by team and SLA state.
main(function () {
  const teams = Db.byId('Teams');
  const open = Db.all('Tickets', [Db.ne('status', 'SOLVED')]);
  const empty = function () { return { open: 0, onTrack: 0, atRisk: 0, breached: 0, unassigned: 0 }; };
  const byTeam = {};
  Object.keys(teams).forEach(function (id) { byTeam[teams[id].name] = empty(); });
  const total = empty();
  open.forEach(function (t) {
    const name = Reports.teamName(teams, t.team_id);
    const row = byTeam[name] || (byTeam[name] = empty());
    [row, total].forEach(function (r) {
      r.open++;
      if (t.sla_state === 'BREACHED') r.breached++;
      else if (t.sla_state === 'AT_RISK') r.atRisk++;
      else r.onTrack++;
      if (!t.assignee_email) r.unassigned++;
    });
  });
  return { total: total, byTeam: byTeam };
});
