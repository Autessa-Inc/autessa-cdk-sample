// Change one tier and priority's targets. New tickets and priority changes use them from now on.
main(function (who) {
  const p = Db.get('SlaPolicies', Input.int('policyId', { required: true, label: 'Policy' }), 'SLA policy');
  const first = Input.int('firstResponseMinutes', { required: true, min: 1, max: 525600, label: 'First response target' });
  const resolution = Input.int('resolutionMinutes', { required: true, min: 1, max: 525600, label: 'Resolution target' });
  if (resolution < first) fail('BAD_INPUT', 'The resolution target can\'t be shorter than the first response target.');
  Db.update('SlaPolicies', p.id, { first_response_minutes: first, resolution_minutes: resolution });
  Audit.record(who, {
    entity: 'SLA_POLICY', entityId: p.id, action: 'sla_policy_changed',
    summary: who.name + ' changed the ' + Labels.word(p.tier) + ' / ' + Labels.word(p.priority) + ' SLA to ' + first + ' min first response and ' + resolution + ' min resolution.',
    before: { first_response_minutes: p.first_response_minutes, resolution_minutes: p.resolution_minutes }, after: { first_response_minutes: first, resolution_minutes: resolution },
  });
  return { id: p.id, tier: p.tier, priority: p.priority, firstResponseMinutes: first, resolutionMinutes: resolution };
});
