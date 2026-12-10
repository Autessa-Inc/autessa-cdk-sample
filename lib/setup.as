// The set-up guide: the steps an admin walks through after the first deploy, and where each one stands. Its state is
// data in Settings (setup_company, setup_team, setup_portal, setup_email: DONE, SKIPPED or empty), so it survives
// a reload and an admin can come back to any step later from Settings.
const SETUP_STEPS = [
  { key: 'company', setting: 'setup_company', label: 'Your company', skippable: false },
  { key: 'team', setting: 'setup_team', label: 'Team', skippable: true },
  { key: 'portal', setting: 'setup_portal', label: 'Customer portal address', skippable: true },
  { key: 'email', setting: 'setup_email', label: 'Support email', skippable: true },
];
const SETUP_STATES = ['DONE', 'SKIPPED'];

const Setup = {
  step(key) {
    const s = SETUP_STEPS.find(function (x) { return x.key === String(key || '').toLowerCase(); });
    if (!s) fail('BAD_INPUT', 'There is no set-up step called ' + key + '.');
    return s;
  },
  stateOf(step) { return Settings.get(step.setting) || ''; },
  steps() {
    return SETUP_STEPS.map(function (s) { return { key: s.key, label: s.label, skippable: s.skippable, state: Setup.stateOf(s) || 'TODO' }; });
  },
  /** Records a step as DONE, SKIPPED or not yet ('') and audits it when it changed. */
  mark(who, key, state) {
    const step = Setup.step(key);
    const before = Setup.stateOf(step);
    if (before === state) return false;
    Settings.put(step.setting, state);
    const words = state === 'DONE' ? 'finished' : state === 'SKIPPED' ? 'skipped' : 'reopened';
    Audit.record(who, { entity: 'SETUP', action: 'setup_step_' + (state ? state.toLowerCase() : 'reopened'), summary: who.name + ' ' + words + ' the set-up step "' + step.label + '".', before: { state: before || null }, after: { state: state || null } });
    return true;
  },
  completedAt() { return Settings.get('setup_completed_at') || null; },
};

// The company profile, as the guide's first step and the portal show it.
const Company = {
  FIELDS: [
    { input: 'companyName', key: 'company_name', label: 'Company name' },
    { input: 'supportTeamName', key: 'support_team_name', label: 'Support team name' },
    { input: 'logoUrl', key: 'logo_url', label: 'Logo link' },
    { input: 'brandColor', key: 'brand_color', label: 'Brand color' },
    { input: 'timeZone', key: 'time_zone', label: 'Time zone' },
    { input: 'businessDays', key: 'business_days', label: 'Business days' },
    { input: 'businessHoursStart', key: 'business_hours_start', label: 'Opening time' },
    { input: 'businessHoursEnd', key: 'business_hours_end', label: 'Closing time' },
    { input: 'ticketPrefix', key: 'ticket_reference_prefix', label: 'Ticket reference letters' },
  ],
  profile() {
    const out = {};
    Company.FIELDS.forEach(function (f) { out[f.input] = Settings.get(f.key); });
    out.businessDays = String(out.businessDays || '').split(',').filter(Boolean);
    return out;
  },
};
