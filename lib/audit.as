// The audit trail. AuditEvents is append-only: Autessa refuses any change or delete, and the build refuses a tool that
// declares an update on it. Each row says who did what, when (UTC), and the changed fields before and after.
const Audit = {
  record(who, e) {
    Db.insert('AuditEvents', {
      ticket_id: e.ticketId || 0,
      entity: e.entity || 'TICKET',
      entity_id: e.entityId || e.ticketId || 0,
      action: e.action,
      actor_email: who.email,
      actor_role: who.role,
      summary: String(e.summary).slice(0, 480),
      before_value: e.before === undefined ? null : JSON.stringify(e.before),
      after_value: e.after === undefined ? null : JSON.stringify(e.after),
      happened_at: Dates.now(),
    });
  },
};
