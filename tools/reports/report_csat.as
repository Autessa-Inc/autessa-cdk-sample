// Customer ratings in the period: the average, how many, the spread from 1 to 5, and by team.
main(function () {
  const days = Reports.days();
  const since = Dates.daysAgo(days);
  const teams = Db.byId('Teams');
  const ratings = Db.all('CsatRatings', [Db.gte('rated_at', since)]);
  const tickets = Db.byId('Tickets');
  const avg = function (list) { return list.length ? Math.round((list.reduce(function (s, r) { return s + r.score; }, 0) * 100) / list.length) / 100 : null; };
  const grouped = {};
  ratings.forEach(function (r) {
    const t = tickets[r.ticket_id];
    const name = Reports.teamName(teams, t ? t.team_id : null);
    (grouped[name] = grouped[name] || []).push(r);
  });
  const byTeam = {};
  Object.keys(grouped).forEach(function (k) { byTeam[k] = { average: avg(grouped[k]), responses: grouped[k].length }; });
  return {
    periodDays: days,
    average: avg(ratings),
    responses: ratings.length,
    byScore: Reports.countBy(ratings, function (r) { return String(r.score); }, ['1', '2', '3', '4', '5']),
    byTeam: byTeam,
  };
});
