// Small helpers for the report tools. Reports show counts and percentages, never money.
const Reports = {
  days() { return Input.int('days', { label: 'Period', min: 1, max: 365 }) || 30; },
  /** { key: count } for each value, with every expected key present. */
  countBy(rows, keyOf, keys) {
    const out = {};
    (keys || []).forEach(function (k) { out[k] = 0; });
    rows.forEach(function (r) { const k = keyOf(r); out[k] = (out[k] || 0) + 1; });
    return out;
  },
  percent(part, whole) { return whole ? Math.round((part * 1000) / whole) / 10 : null; },
  teamName(teams, id) { return teams[id] ? teams[id].name : 'No team'; },
};
