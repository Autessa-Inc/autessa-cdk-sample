// Who the signed-in person is on the desk. The staff desk uses it to show the screens their role allows.
main(function (who) {
  const team = who.teamId ? Db.one('Teams', [Db.eq('id', who.teamId)]) : null;
  return { email: who.email, name: who.name, role: who.role, team: team ? { id: team.id, name: team.name } : null };
});
