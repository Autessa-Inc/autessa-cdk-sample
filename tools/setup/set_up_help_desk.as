// First run in a new tenant, the set-up guide's first step. Deploys create tables, not rows, so the desk starts empty and
// nobody is on it. The guide then walks the new admin through the company profile, the team, the portal's address and
// the support mailbox.
// Only the person named in the stage's firstAdminEmail can run this, and only while nobody is on the desk.
main(function (who) {
  if (who.kind === 'staff' || Db.query('StaffMembers', [], { pageSize: 1 }).length) fail('ALREADY_SET_UP', 'The help desk is already set up. Ask an admin to add you on the Team screen.');
  if (!FIRST_ADMIN_EMAIL || who.email !== String(FIRST_ADMIN_EMAIL).toLowerCase()) fail('NOT_ALLOWED', 'Only the first admin named for this deploy can set up the help desk.');

  const actor = { email: who.email, role: 'admin', name: who.email };
  const created = { staff: 0, teams: 0, slaPolicies: 0, routingRules: 0, settings: 0 };
  let team = Db.all('Teams', [])[0];
  if (!team) { team = Db.insert('Teams', { name: 'Support', description: 'Every ticket, until you add more teams and routing rules', active: true }); created.teams++; }
  Db.insert('StaffMembers', { email: who.email, name: who.email.split('@')[0], staff_role: 'ADMIN', team_id: team.id, active: true });
  created.staff++;

  if (!Db.all('SlaPolicies', []).length) {
    Object.keys(SLA_FALLBACK).forEach(function (tier) {
      Object.keys(SLA_FALLBACK[tier]).forEach(function (priority) {
        const f = SLA_FALLBACK[tier][priority];
        Db.insert('SlaPolicies', { tier: tier, priority: priority, first_response_minutes: f[0], resolution_minutes: f[1] });
        created.slaPolicies++;
      });
    });
  }
  if (!Db.all('RoutingRules', []).length) { Db.insert('RoutingRules', { position: 1000, match_field: 'ANY', match_value: null, team_id: team.id, active: true }); created.routingRules++; }
  const saved = Settings.rows();
  Object.keys(SETTING_SPECS).forEach(function (key) {
    if (saved[key] || SETTING_SPECS[key].managed) return;
    const spec = SETTING_SPECS[key];
    Db.insert('Settings', { setting_key: key, setting_value: spec.fallback, description: spec.description, public: spec.public });
    created.settings++;
  });
  Audit.record(actor, { entity: 'STAFF', action: 'desk_set_up', summary: who.email + ' set up the help desk.', after: created });
  return created;
});
