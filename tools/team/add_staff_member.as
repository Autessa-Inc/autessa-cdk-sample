// Add someone to the desk. They sign in with their own Autessa account; their role here decides what they can do.
main(function (who) {
  const email = Input.email('email', { required: true, label: 'Email' });
  const name = Input.text('name', { required: true, max: 80, label: 'Name' });
  const role = Input.text('role', { required: true, oneOf: ['AGENT', 'LEAD', 'ADMIN'], label: 'Role' });
  const teamId = Input.int('teamId', { label: 'Team' });
  let team = null;
  if (teamId !== null) {
    team = Db.one('Teams', [Db.eq('id', teamId), Db.eq('active', true)]);
    if (!team) fail('NOT_FOUND', 'We could not find that team.');
  }
  if (Db.one('StaffMembers', [Db.eq('email', email)])) fail('DUPLICATE', email + ' is already on the desk. Change their role or team instead.');
  const s = Db.insert('StaffMembers', { email: email, name: name, staff_role: role, team_id: team ? team.id : null, active: true });
  Audit.record(who, { entity: 'STAFF', entityId: s.id, action: 'staff_added', summary: who.name + ' added ' + name + ' as ' + Labels.word(role) + (team ? ' on ' + team.name : '') + '.', after: { email: email, staff_role: role, team_id: team ? team.id : null } });
  return { id: s.id, email: email, name: name, role: role, teamId: team ? team.id : null, active: true };
});
