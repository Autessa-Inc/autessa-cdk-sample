// Rename a team, change what it handles, or turn it off. Only the fields sent change.
main(function (who) {
  const t = Db.get('Teams', Input.int('teamId', { required: true, label: 'Team' }), 'team');
  const changes = {};
  const name = Input.text('name', { max: 60, label: 'Team name' });
  const description = Input.text('description', { max: 200, label: 'Description' });
  const active = Input.bool('active');
  if (name !== null && name !== t.name) changes.name = name;
  if (description !== null && description !== t.description) changes.description = description;
  if (active !== null && active !== (t.active === true)) changes.active = active;
  if (!Object.keys(changes).length) return { id: t.id, unchanged: true };
  Db.update('Teams', t.id, changes);
  const before = {};
  Object.keys(changes).forEach(function (k) { before[k] = t[k]; });
  Audit.record(who, { entity: 'TEAM', entityId: t.id, action: 'team_changed', summary: who.name + ' changed the team ' + t.name + (changes.active === false ? ' (turned off)' : '') + '.', before: before, after: changes });
  const next = Object.assign({}, t, changes);
  return { id: t.id, name: next.name, description: next.description || '', active: next.active === true };
});
