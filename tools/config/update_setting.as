// Change one setting. A setting nobody has saved yet is added with its description and whether the portal may read it.
// The set-up guide's own settings (the portal's address, the support mailbox) change only through the guide's tools,
// which check them with Autessa first.
main(function (who) {
  const key = Input.text('key', { required: true, max: 80, label: 'Setting' });
  const spec = SETTING_SPECS[key];
  if (!spec) fail('NOT_FOUND', 'There is no setting called ' + key + '.');
  if (spec.managed) fail('USE_SETUP_GUIDE', 'This is changed in the set-up guide. Open Settings, then the set-up guide.');
  const value = Settings.clean(key, variables.get('value'), 'Value');
  const row = Settings.rows()[key];
  const before = Settings.put(key, value);
  Audit.record(who, { entity: 'SETTING', entityId: row ? row.id : 0, action: 'setting_changed', summary: who.name + ' changed ' + key + ' from "' + before + '" to "' + value + '".', before: { value: before }, after: { value: value } });
  return { key: key, value: value };
});
