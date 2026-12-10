// Add a team. Names are unique, so routing rules and people are never placed on the wrong one.
main(function (who) {
  const name = Input.text('name', { required: true, max: 60, label: 'Team name' });
  const description = Input.text('description', { max: 200, label: 'Description' }) || '';
  const taken = Db.all('Teams', []).some(function (t) { return String(t.name).toLowerCase() === name.toLowerCase(); });
  if (taken) fail('DUPLICATE', 'There is already a team called ' + name + '.');
  const team = Db.insert('Teams', { name: name, description: description, active: true });
  Audit.record(who, { entity: 'TEAM', entityId: team.id, action: 'team_created', summary: who.name + ' added the team ' + name + '.', after: { name: name } });
  return { id: team.id, name: name, description: description, active: true };
});
