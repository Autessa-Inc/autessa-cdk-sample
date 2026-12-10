// Every setting an admin changes on the Settings screen, with its saved value (or the fallback) and what it does.
// The set-up guide's own settings are shown in the guide instead.
main(function () {
  const rows = Settings.rows();
  return {
    settings: Object.keys(SETTING_SPECS).filter(function (key) { return !SETTING_SPECS[key].managed; }).map(function (key) {
      const spec = SETTING_SPECS[key];
      return { key: key, value: Settings.get(key), description: spec.description, public: spec.public, wholeNumber: !!spec.whole, kind: spec.check || (spec.whole ? 'whole' : 'text'), saved: !!rows[key] };
    }),
  };
});
