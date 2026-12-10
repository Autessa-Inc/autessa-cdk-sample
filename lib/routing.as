// Routing: which team gets a new ticket, and who in the team. Rules are data (RoutingRules), checked by position;
// an ANY rule catches the rest. Within the team, the ticket goes to whoever has waited longest since their last one.
const Routing = {
  teamFor(ticket, account) {
    const rules = Db.all('RoutingRules', [Db.eq('active', true)], { orderBy: [{ columnName: 'position', direction: 'ASC' }] });
    const tier = account ? account.tier : null;
    for (let i = 0; i < rules.length; i++) {
      const r = rules[i];
      const value = String(r.match_value || '').toUpperCase();
      if (r.match_field === 'ANY' || (r.match_field === 'TIER' && value === tier) || (r.match_field === 'CATEGORY' && value === ticket.category)) {
        const team = Db.one('Teams', [Db.eq('id', r.team_id), Db.eq('active', true)]);
        if (team) return { team: team, rule: r };
      }
    }
    return { team: null, rule: null };
  },

  /** Round robin: the active agent or lead in the team who was given a ticket longest ago (never comes first). */
  nextInTeam(teamId) {
    const people = Db.all('StaffMembers', [Db.eq('team_id', teamId), Db.eq('active', true), Db.isIn('staff_role', ['AGENT', 'LEAD'])]);
    people.sort(function (a, b) {
      const x = a.last_assigned_at || '';
      const y = b.last_assigned_at || '';
      return x < y ? -1 : x > y ? 1 : a.id - b.id;
    });
    return people[0] || null;
  },
};

// Checks for the routing rule editors (create_routing_rule, update_routing_rule).
const RuleInput = {
  value(field, raw) {
    if (field === 'ANY') return null;
    if (!raw) fail('MISSING_INPUT', 'Please choose the ' + (field === 'TIER' ? 'tier' : 'category') + ' this rule matches.');
    const v = String(raw).toUpperCase();
    const choices = field === 'TIER' ? TIERS : CATEGORIES;
    if (choices.indexOf(v) < 0) fail('BAD_INPUT', 'Choose one of: ' + choices.map(Labels.word).join(', ') + '.');
    return v;
  },
  team(id) {
    const team = Db.one('Teams', [Db.eq('id', id), Db.eq('active', true)]);
    if (!team) fail('NOT_FOUND', 'We could not find that team.');
    return team;
  },
  describe(field, value) {
    if (field === 'ANY') return 'all other tickets';
    return field === 'TIER' ? 'tickets from ' + Labels.word(value) + ' accounts' : Labels.word(value) + ' tickets';
  },
};
