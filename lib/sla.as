// SLA targets and state. Targets are data (SlaPolicies: tier x priority -> minutes); the values here are fallbacks for
// a pair nobody has saved. Times are calendar minutes from when the ticket was opened.
const SLA_FALLBACK = {
  ENTERPRISE: { URGENT: [30, 240], HIGH: [60, 480], NORMAL: [240, 1440], LOW: [480, 2880] },
  BUSINESS: { URGENT: [60, 480], HIGH: [120, 960], NORMAL: [480, 2880], LOW: [1440, 5760] },
  STANDARD: { URGENT: [240, 1440], HIGH: [480, 2880], NORMAL: [1440, 4320], LOW: [2880, 10080] },
};

const Sla = {
  /** { firstResponseMinutes, resolutionMinutes } for an account tier and a priority. Needs SlaPolicies declared. */
  policy(tier, priority) {
    const t = tier || 'STANDARD';
    const row = Db.one('SlaPolicies', [Db.eq('tier', t), Db.eq('priority', priority)]);
    if (row) return { firstResponseMinutes: row.first_response_minutes, resolutionMinutes: row.resolution_minutes };
    const f = (SLA_FALLBACK[t] || SLA_FALLBACK.STANDARD)[priority] || SLA_FALLBACK.STANDARD.NORMAL;
    return { firstResponseMinutes: f[0], resolutionMinutes: f[1] };
  },
  dues(openedAt, policy) {
    return { first_response_due: Dates.addMinutes(openedAt, policy.firstResponseMinutes), resolution_due: Dates.addMinutes(openedAt, policy.resolutionMinutes) };
  },

  // One target: BREACHED once it's late, AT_RISK once the warning share of its time has passed, else ON_TRACK.
  // A target that was met (doneAt) stays met; one met late stays BREACHED.
  target(openedAt, due, doneAt, nowMs, atRiskShare) {
    if (!due) return 'ON_TRACK';
    const dueMs = Dates.ms(due);
    if (doneAt) return Dates.ms(doneAt) > dueMs ? 'BREACHED' : 'ON_TRACK';
    if (nowMs > dueMs) return 'BREACHED';
    const start = Dates.ms(openedAt);
    if (start !== null && dueMs > start && (nowMs - start) / (dueMs - start) >= atRiskShare) return 'AT_RISK';
    return 'ON_TRACK';
  },
  RANK: { ON_TRACK: 0, AT_RISK: 1, BREACHED: 2 },

  /** The worse of the first-response and resolution states. */
  stateOf(t, nowMs) {
    const share = Settings.int('sla_at_risk_percent') / 100;
    const now = nowMs === undefined ? Date.now() : nowMs;
    const opened = Dates.of(t, 'opened_at');
    // Solving a ticket also answers it, so a ticket solved without a reply has met its first-response target then.
    const a = Sla.target(opened, t.first_response_due, t.first_responded_at || t.resolved_at, now, share);
    const b = Sla.target(opened, t.resolution_due, t.resolved_at, now, share);
    return Sla.RANK[a] >= Sla.RANK[b] ? a : b;
  },

  /** Whether a solved ticket met both targets. */
  met(t) {
    const answered = t.first_responded_at || t.resolved_at;
    const firstOk = !t.first_response_due || (answered && answered <= t.first_response_due);
    const resolvedOk = !t.resolution_due || (t.resolved_at && t.resolved_at <= t.resolution_due);
    return !!(firstOk && resolvedOk);
  },
};
