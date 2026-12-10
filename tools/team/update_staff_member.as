// Change someone's role or team, or take them off the desk. The desk always keeps at least one active admin.
main(function (who) {
  const s = Db.get('StaffMembers', Input.int('staffId', { required: true, label: 'Staff member' }), 'staff member');
  if (s.staff_role === 'AUTOMATION') fail('NOT_ALLOWED', 'The automation user is managed by the deploy, not here.');
  const changes = {};
  const name = Input.text('name', { max: 80, label: 'Name' });
  const role = Input.text('role', { oneOf: ['AGENT', 'LEAD', 'ADMIN'], label: 'Role' });
  const teamId = Input.int('teamId', { label: 'Team' });
  const active = Input.bool('active');
  if (name !== null && name !== s.name) changes.name = name;
  if (role !== null && role !== s.staff_role) changes.staff_role = role;
  if (teamId !== null && teamId !== s.team_id) {
    if (!Db.one('Teams', [Db.eq('id', teamId), Db.eq('active', true)])) fail('NOT_FOUND', 'We could not find that team.');
    changes.team_id = teamId;
  }
  if (active !== null && active !== (s.active === true)) changes.active = active;
  if (!Object.keys(changes).length) return { id: s.id, unchanged: true };

  const losesAdmin = s.staff_role === 'ADMIN' && s.active === true && (changes.active === false || (changes.staff_role && changes.staff_role !== 'ADMIN'));
  if (losesAdmin) {
    const admins = Db.all('StaffMembers', [Db.eq('staff_role', 'ADMIN'), Db.eq('active', true)]);
    if (admins.length <= 1) fail('LAST_ADMIN', 'The desk needs at least one admin. Make someone else an admin first.');
  }
  Db.update('StaffMembers', s.id, changes);
  const before = {};
  Object.keys(changes).forEach(function (k) { before[k] = s[k]; });
  const next = Object.assign({}, s, changes);
  const what = changes.active === false ? 'took ' + s.name + ' off the desk' : changes.active === true ? 'put ' + s.name + ' back on the desk' : 'changed ' + s.name + ' to ' + Labels.word(next.staff_role);
  Audit.record(who, { entity: 'STAFF', entityId: s.id, action: 'staff_changed', summary: who.name + ' ' + what + '.', before: before, after: changes });
  return { id: s.id, email: s.email, name: next.name, role: next.staff_role, teamId: next.team_id || null, active: next.active === true };
});
