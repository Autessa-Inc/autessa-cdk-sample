// Change a routing rule, or turn it off. Only the fields sent change.
main(function (who) {
  const r = Db.get('RoutingRules', Input.int('ruleId', { required: true, label: 'Rule' }), 'routing rule');
  const field = Input.text('matchField', { oneOf: ['TIER', 'CATEGORY', 'ANY'], label: 'Match on' }) || r.match_field;
  const changes = { match_field: field, match_value: RuleInput.value(field, Input.text('matchValue', { max: 40, label: 'Match value' }) || r.match_value) };
  const position = Input.int('position', { min: 0, max: 100000, label: 'Position' });
  if (position !== null) changes.position = position;
  const teamId = Input.int('teamId', { label: 'Team' });
  const team = RuleInput.team(teamId !== null ? teamId : r.team_id);
  changes.team_id = team.id;
  const active = Input.bool('active');
  if (active !== null) changes.active = active;
  const before = {};
  const after = {};
  Object.keys(changes).forEach(function (k) { if ((r[k] === undefined ? null : r[k]) !== changes[k]) { before[k] = r[k]; after[k] = changes[k]; } });
  if (!Object.keys(after).length) return { id: r.id, unchanged: true };
  Db.update('RoutingRules', r.id, after);
  const next = Object.assign({}, r, after);
  Audit.record(who, {
    entity: 'ROUTING_RULE', entityId: r.id, action: 'routing_rule_changed',
    summary: who.name + ' changed a routing rule: ' + RuleInput.describe(next.match_field, next.match_value) + ' go to ' + team.name + (next.active ? '' : ' (turned off)') + '.',
    before: before, after: after,
  });
  return { id: r.id, position: next.position, matchField: next.match_field, matchValue: next.match_value || '', team: { id: team.id, name: team.name }, active: next.active === true };
});
