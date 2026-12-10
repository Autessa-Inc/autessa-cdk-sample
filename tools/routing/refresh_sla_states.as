// Runs every five minutes (schedule RefreshSlaStates). Brings each unsolved ticket's SLA state up to date and records
// each new breach in the audit trail, so the timeline shows when a ticket went late.
main(function (who) {
  const open = Db.all('Tickets', [Db.ne('status', 'SOLVED')]);
  let changed = 0;
  let breached = 0;
  open.forEach(function (t) {
    const state = Sla.stateOf(t);
    if (state === (t.sla_state || 'ON_TRACK')) return;
    Db.update('Tickets', t.id, { sla_state: state });
    changed++;
    if (state === 'BREACHED') {
      breached++;
      const which = !t.first_responded_at && t.first_response_due && Dates.ms(t.first_response_due) < Date.now() ? 'first-response' : 'resolution';
      Audit.record(who, { ticketId: t.id, action: 'sla_breached', summary: 'The ' + which + ' target was missed.', before: { sla_state: t.sla_state || 'ON_TRACK' }, after: { sla_state: state } });
    }
  });
  return { checked: open.length, changed: changed, breached: breached };
});
