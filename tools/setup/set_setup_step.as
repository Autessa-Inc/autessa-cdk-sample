// Records a set-up step as done or skipped, or reopens it. The company step is done only by saving the profile, and
// the portal and email steps are done by their own tools once Autessa confirms them, so here they can only be skipped
// or reopened.
main(function (who) {
  const step = Setup.step(Input.text('step', { required: true, max: 20, label: 'Step' }));
  const state = Input.text('state', { required: true, oneOf: ['DONE', 'SKIPPED', 'TODO'], label: 'State' });
  if (state === 'DONE' && step.key !== 'team') fail('BAD_INPUT', 'Finish "' + step.label + '" on its own screen.');
  if (state === 'SKIPPED' && !step.skippable) fail('BAD_INPUT', '"' + step.label + '" can\'t be skipped.');
  const value = state === 'TODO' ? '' : state;
  Setup.mark(who, step.key, value);
  return { step: step.key, state: value || 'TODO' };
});
