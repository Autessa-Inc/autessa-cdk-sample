// One ticket with its whole conversation, internal notes included (this is a staff tool).
main(function (who) {
  const t = Scope.ticket(who, Input.int('ticketId', { required: true, label: 'Ticket' }));
  const ctx = Tickets.context();
  const messages = Db.all('Messages', [Db.eq('ticket_id', t.id)]).map(function (m) {
    return {
      id: m.id, visibility: m.visibility, authorKind: m.author_kind, authorName: m.author_name || (m.author_kind === 'CUSTOMER' ? 'Customer' : 'Support'),
      authorEmail: m.author_email || null, body: m.body, redactedCount: m.redacted_count || 0, sentAt: Dates.of(m, 'sent_at'),
    };
  });
  return { ticket: Tickets.view(t, ctx), messages: messages };
});
