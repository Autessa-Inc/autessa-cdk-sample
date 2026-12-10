// Change a saved reply, or turn it off. Only the fields sent change.
main(function (who) {
  const m = Db.get('Macros', Input.int('macroId', { required: true, label: 'Saved reply' }), 'saved reply');
  const changes = {};
  const title = Input.text('title', { max: 80, label: 'Title' });
  const body = Input.text('body', { max: 8000, label: 'Reply' });
  const active = Input.bool('active');
  if (title !== null && title !== m.title) changes.title = title;
  if (body !== null && body !== m.body) changes.body = body;
  if (active !== null && active !== (m.active === true)) changes.active = active;
  if (!Object.keys(changes).length) return { id: m.id, unchanged: true };
  Db.update('Macros', m.id, changes);
  const before = {};
  Object.keys(changes).forEach(function (k) { before[k] = m[k]; });
  const what = changes.active === false ? 'turned off' : changes.active === true ? 'turned on' : 'changed';
  Audit.record(who, { entity: 'MACRO', entityId: m.id, action: 'macro_changed', summary: who.name + ' ' + what + ' the saved reply "' + (changes.title || m.title) + '".', before: before, after: changes });
  const next = Object.assign({}, m, changes);
  return { id: m.id, title: next.title, body: next.body, active: next.active === true };
});
