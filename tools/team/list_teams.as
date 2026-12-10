// The teams and who is on each. People not on a team are listed too, so an admin can place them.
main(function () {
  const staff = Db.all('StaffMembers', []).filter(function (s) { return s.staff_role !== 'AUTOMATION'; });
  const person = function (s) { return { id: s.id, email: s.email, name: s.name, role: s.staff_role, active: s.active === true, teamId: s.team_id || null }; };
  const teams = Db.all('Teams', []);
  const known = {};
  teams.forEach(function (t) { known[t.id] = true; });
  return {
    teams: teams.map(function (t) {
      return { id: t.id, name: t.name, description: t.description || '', active: t.active === true, members: staff.filter(function (s) { return s.team_id === t.id; }).map(person) };
    }),
    withoutTeam: staff.filter(function (s) { return !s.team_id || !known[s.team_id]; }).map(person),
  };
});
