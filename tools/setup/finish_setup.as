// Finishes the set-up guide. The company profile is the one step that can't be left for later; the rest can be done any
// time from Settings, and the guide lists what's left.
main(function (who) {
  if (Setup.stateOf(Setup.step('company')) !== 'DONE') fail('NOT_READY', 'Save your company profile first. It is the first step of the guide.');
  const left = Setup.steps().filter(function (s) { return s.state !== 'DONE'; }).map(function (s) { return s.label; });
  let at = Setup.completedAt();
  if (!at) {
    at = Dates.now();
    Settings.put('setup_completed_at', at);
    Audit.record(who, { entity: 'SETUP', action: 'setup_finished', summary: who.name + ' finished setting up the help desk' + (left.length ? ' (still to do: ' + left.join(', ') + ').' : '.'), after: { completedAt: at, left: left } });
  }
  return { completedAt: at, left: left };
});
