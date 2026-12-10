// Tickets opened in the period, counted by status, priority and team.
main(function () {
  const days = Reports.days();
  const since = Dates.daysAgo(days);
  const teams = Db.byId('Teams');
  const rows = Db.all('Tickets', [Db.gte('opened_at', since)]);
  return {
    periodDays: days,
    total: rows.length,
    byStatus: Reports.countBy(rows, function (t) { return t.status; }, STATUSES),
    byPriority: Reports.countBy(rows, function (t) { return t.priority; }, PRIORITIES),
    byTeam: Reports.countBy(rows, function (t) { return Reports.teamName(teams, t.team_id); }, Object.keys(teams).map(function (id) { return teams[id].name; })),
  };
});
