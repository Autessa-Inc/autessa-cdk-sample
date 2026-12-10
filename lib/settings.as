// The desk's settings are data in the Settings table, changed by admins without a deploy. The values here are only
// fallbacks, for a setting nobody has saved yet, plus what each setting means, whether the portal may read it and how
// a new value is checked.
//
// `managed` settings hold the set-up guide's state (its steps, the portal's own address, the linked support mailbox).
// Only the guide's own tools change them, after checking with Autessa, so the Settings screen doesn't list them.
const SETTING_SPECS = {
  company_name: { fallback: 'Quillfeather', public: true, description: 'Your company\'s name, shown in the portal and in reply emails' },
  support_team_name: { fallback: 'Quillfeather Support', public: true, description: 'What your support team is called; it signs reply emails and heads the portal' },
  product_name: { fallback: 'Quillfeather Notes', public: true, description: 'The product customers ask about' },
  logo_url: { fallback: '', public: true, check: 'url', optional: true, description: 'A link to your logo (https), shown in the portal\'s header' },
  brand_color: { fallback: '#4f46e5', public: true, check: 'color', description: 'Your brand color, used for the portal\'s buttons and links' },
  time_zone: { fallback: 'UTC', public: true, check: 'zone', description: 'Your support team\'s time zone' },
  business_days: { fallback: 'MON,TUE,WED,THU,FRI', public: true, check: 'days', description: 'The days your team answers tickets' },
  business_hours_start: { fallback: '09:00', public: true, check: 'time', description: 'When your team starts answering, in your time zone' },
  business_hours_end: { fallback: '17:00', public: true, check: 'time', description: 'When your team stops answering, in your time zone' },
  ticket_reference_prefix: { fallback: 'QF', public: false, check: 'prefix', description: 'The letters before a ticket number in email subjects, as in [QF-1042]' },
  portal_welcome: { fallback: 'How can we help?', public: true, description: 'The heading on the portal\'s first screen' },
  csat_question: { fallback: 'How did we do on this request?', public: true, description: 'The question customers see when rating a solved ticket' },
  csat_thanks: { fallback: 'Thank you. Every rating is read by our support leads.', public: true, description: 'What customers see after rating' },
  credit_approval_threshold_cents: { fallback: '10000', public: false, whole: { min: 0, max: 100000000 }, description: 'Credits above this many cents need a team lead\'s approval' },
  sla_at_risk_percent: { fallback: '75', public: false, whole: { min: 1, max: 99 }, description: 'A ticket is At risk once this share of its SLA time has passed' },

  // ---- The set-up guide's state (managed) ----
  setup_company: { fallback: '', public: false, managed: true, description: 'Set-up guide: your company (DONE)' },
  setup_team: { fallback: '', public: false, managed: true, description: 'Set-up guide: team (DONE or SKIPPED)' },
  setup_portal: { fallback: '', public: false, managed: true, description: 'Set-up guide: customer portal address (DONE or SKIPPED)' },
  setup_email: { fallback: '', public: false, managed: true, description: 'Set-up guide: support email (DONE or SKIPPED)' },
  setup_completed_at: { fallback: '', public: false, managed: true, description: 'When an admin finished the set-up guide (UTC)' },
  portal_domain: { fallback: '', public: false, managed: true, description: 'The customer portal\'s own address, such as support.example.com' },
  portal_domain_id: { fallback: '', public: false, managed: true, description: 'Autessa\'s id for that address' },
  portal_domain_status: { fallback: '', public: false, managed: true, description: 'That address\'s state when last checked' },
  portal_domain_live_url: { fallback: '', public: false, managed: true, description: 'The portal\'s address once it is live' },
  mailbox_provider: { fallback: '', public: false, managed: true, description: 'GMAIL or OUTLOOK' },
  mailbox_connector_id: { fallback: '', public: false, managed: true, description: 'The Autessa connection to the support mailbox' },
  mailbox_address: { fallback: '', public: true, managed: true, description: 'The support mailbox\'s address; the portal shows it as a way to reach you' },
  mailbox_folder_id: { fallback: '', public: false, managed: true, description: 'The label or folder handled emails are filed in (empty: they stay in the inbox, marked read)' },
  mailbox_folder_name: { fallback: '', public: false, managed: true, description: 'That label or folder\'s name' },
  mailbox_test_sent_at: { fallback: '', public: false, managed: true, description: 'When the last test email was sent (UTC)' },
  mailbox_last_checked_at: { fallback: '', public: false, managed: true, description: 'When the mailbox was last checked for new emails (UTC)' },
  mailbox_last_error: { fallback: '', public: false, managed: true, description: 'Why the last mailbox check failed, in plain words (empty when it worked)' },
};

const DAY_KEYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

// Checks for a new value, by the spec's `check`. Each returns the cleaned value or fails with a message for the screen.
const SettingCheck = {
  url(v, label) {
    if (!/^https:\/\/[^\s"'<>]{3,490}$/.test(v)) fail('BAD_INPUT', label + ' must be a web address that starts with https://.');
    return v;
  },
  color(v, label) {
    if (!/^#[0-9a-fA-F]{6}$/.test(v)) fail('BAD_INPUT', label + ' must be a color such as #4f46e5.');
    return v.toLowerCase();
  },
  zone(v, label) {
    if (!/^(UTC|[A-Za-z]+(?:\/[A-Za-z0-9_+\-]+){1,2})$/.test(v)) fail('BAD_INPUT', label + ' must be a time zone such as America/New_York.');
    return v;
  },
  time(v, label) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) fail('BAD_INPUT', label + ' must be a time such as 09:00.');
    return v;
  },
  days(v, label) {
    const days = String(v).toUpperCase().split(/[\s,]+/).filter(Boolean);
    if (!days.length || days.some(function (d) { return DAY_KEYS.indexOf(d) < 0; })) fail('BAD_INPUT', label + ': choose at least one day.');
    return DAY_KEYS.filter(function (d) { return days.indexOf(d) >= 0; }).join(',');
  },
  prefix(v, label) {
    const up = String(v).toUpperCase();
    if (!/^[A-Z]{2,5}$/.test(up)) fail('BAD_INPUT', label + ' must be 2 to 5 letters, such as QF.');
    return up;
  },
};

const Settings = {
  _rows: null,
  rows() {
    if (Settings._rows === null) {
      Settings._rows = {};
      Db.all('Settings', []).forEach(function (r) { Settings._rows[r.setting_key] = r; });
    }
    return Settings._rows;
  },
  get(key) {
    const row = Settings.rows()[key];
    if (row && row.setting_value !== null && row.setting_value !== undefined && String(row.setting_value) !== '') return String(row.setting_value);
    return SETTING_SPECS[key] ? SETTING_SPECS[key].fallback : null;
  },
  int(key) {
    const v = parseInt(Settings.get(key), 10);
    return isNaN(v) ? parseInt(SETTING_SPECS[key].fallback, 10) : v;
  },
  /** A new value for a setting an admin may change, checked and cleaned. Fails with a plain message. */
  clean(key, raw, label) {
    const spec = SETTING_SPECS[key];
    const v = raw === null || raw === undefined ? '' : String(raw).trim();
    if (v === '') {
      if (spec.optional) return '';
      fail('MISSING_INPUT', 'Please provide ' + label.toLowerCase() + '.');
    }
    if (spec.whole) {
      if (!/^\d{1,12}$/.test(v)) fail('BAD_INPUT', label + ' must be a whole number.');
      const n = parseInt(v, 10);
      if (n < spec.whole.min) fail('BAD_INPUT', label + ' must be at least ' + spec.whole.min + '.');
      if (n > spec.whole.max) fail('BAD_INPUT', label + ' must be at most ' + spec.whole.max + '.');
      return String(n);
    }
    if (v.length > 2000) fail('INPUT_TOO_LONG', label + ' is too long.');
    return spec.check ? SettingCheck[spec.check](v, label) : v;
  },
  /** Saves a value: updates the row, or adds it with its description. Returns the value before. */
  put(key, value) {
    const spec = SETTING_SPECS[key];
    if (!spec) throw new Error('Unknown setting ' + key);
    const v = value === null || value === undefined ? '' : String(value);
    const before = Settings.get(key);
    const row = Settings.rows()[key];
    if (row) {
      if (String(row.setting_value === null || row.setting_value === undefined ? '' : row.setting_value) !== v) Db.update('Settings', row.id, { setting_value: v });
      row.setting_value = v;
    } else {
      const r = Db.insert('Settings', { setting_key: key, setting_value: v, description: spec.description, public: spec.public });
      Settings._rows[key] = { id: r.id, setting_key: key, setting_value: v };
    }
    return before;
  },
};
