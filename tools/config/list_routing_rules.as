// The routing rules in the order they are checked, with their team's name.
main(function () {
  const teams = Db.byId('Teams');
  return {
    rules: Db.all('RoutingRules', [], { orderBy: [{ columnName: 'position', direction: 'ASC' }] }).map(function (r) {
      const t = teams[r.team_id];
      return { id: r.id, position: r.position, matchField: r.match_field, matchValue: r.match_value || '', team: t ? { id: t.id, name: t.name } : null, active: r.active === true };
    }),
  };
});
