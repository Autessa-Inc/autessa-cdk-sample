// Times are stored as UTC text, yyyy-MM-ddTHH:mm:ssZ, so they sort and compare as strings. The apps show them in the
// viewer's local time.
const Dates = {
  iso(ms) { return new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z'); },
  now() { return Dates.iso(Date.now()); },
  ms(iso) { const t = Date.parse(String(iso)); return isNaN(t) ? null : t; },
  addMinutes(iso, minutes) { return Dates.iso(Dates.ms(iso) + minutes * 60000); },
  daysAgo(days) { return Dates.iso(Date.now() - days * 86400000); },
  // A row's own created time, for rows added before opened_at existed or written by hand.
  of(row, column) { return row[column] || (row.created_at ? Dates.iso(Dates.ms(row.created_at)) : null); },
};
