// Of the tickets solved in the period, how many met both SLA targets, overall and by team.
main(function () {
  const days = Reports.days();
  const since = Dates.daysAgo(days);
  const teams = Db.byId('Teams');
  const solved = Db.all('Tickets', [Db.eq('status', 'SOLVED'), Db.gte('resolved_at', since)]);
  const byTeam = {};
  Object.keys(teams).forEach(function (id) { byTeam[teams[id].name] = { solved: 0, met: 0, percent: null }; });
  let met = 0;
  solved.forEach(function (t) {
    const name = Reports.teamName(teams, t.team_id);
    const row = byTeam[name] || (byTeam[name] = { solved: 0, met: 0, percent: null });
    row.solved++;
    if (Sla.met(t)) { row.met++; met++; }
  });
  Object.keys(byTeam).forEach(function (k) { byTeam[k].percent = Reports.percent(byTeam[k].met, byTeam[k].solved); });
  return { periodDays: days, solved: solved.length, met: met, percent: Reports.percent(met, solved.length), byTeam: byTeam };
});
