// Add a routing rule: tickets from an account tier, or in a category, or any ticket, go to a team.
main(function (who) {
  const position = Input.int('position', { required: true, min: 0, max: 100000, label: 'Position' });
  const field = Input.text('matchField', { required: true, oneOf: ['TIER', 'CATEGORY', 'ANY'], label: 'Match on' });
  const value = RuleInput.value(field, Input.text('matchValue', { max: 40, label: 'Match value' }));
  const team = RuleInput.team(Input.int('teamId', { required: true, label: 'Team' }));
  const rule = Db.insert('RoutingRules', { position: position, match_field: field, match_value: value, team_id: team.id, active: true });
  Audit.record(who, { entity: 'ROUTING_RULE', entityId: rule.id, action: 'routing_rule_created', summary: who.name + ' added a routing rule: ' + RuleInput.describe(field, value) + ' go to ' + team.name + ' (position ' + position + ').', after: { position: position, match_field: field, match_value: value, team_id: team.id } });
  return { id: rule.id, position: position, matchField: field, matchValue: value || '', team: { id: team.id, name: team.name }, active: true };
});
