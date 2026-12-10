// The set-up guide's first step. Every field is checked before anything is saved, so a bad value changes nothing.
// One audit row records every field that changed, with its value before and after.
main(function (who) {
  const values = {};
  Company.FIELDS.forEach(function (f) {
    if (f.input === 'ticketPrefix' && !Input.has('ticketPrefix')) { values[f.key] = Settings.get(f.key); return; }
    values[f.key] = Settings.clean(f.key, variables.get(f.input), f.label);
  });
  if (values.business_hours_end <= values.business_hours_start) fail('BAD_INPUT', 'Closing time must be after opening time.');

  const before = {};
  const after = {};
  Object.keys(values).forEach(function (key) {
    const old = Settings.put(key, values[key]);
    if (old !== values[key]) { before[key] = old; after[key] = values[key]; }
  });
  if (Object.keys(after).length) {
    Audit.record(who, { entity: 'SETUP', action: 'company_profile_saved', summary: who.name + ' saved the company profile (' + Object.keys(after).join(', ') + ').', before: before, after: after });
  }
  Setup.mark(who, 'company', 'DONE');
  return Company.profile();
});
