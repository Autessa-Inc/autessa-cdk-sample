// Add a saved reply.
main(function (who) {
  const title = Input.text('title', { required: true, max: 80, label: 'Title' });
  const body = Input.text('body', { required: true, max: 8000, label: 'Reply' });
  const m = Db.insert('Macros', { title: title, body: body, active: true });
  Audit.record(who, { entity: 'MACRO', entityId: m.id, action: 'macro_created', summary: who.name + ' added the saved reply "' + title + '".', after: { title: title } });
  return { id: m.id, title: title, body: body, active: true };
});
