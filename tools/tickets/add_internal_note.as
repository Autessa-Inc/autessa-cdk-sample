// A note for the team. It is stored as INTERNAL, which row security never shows to customers.
main(function (who) {
  const t = Scope.ticket(who, Input.int('ticketId', { required: true, label: 'Ticket' }));
  const note = Input.text('note', { required: true, max: 8000, label: 'Note' });
  const now = Dates.now();
  const m = Db.insert('Messages', { ticket_id: t.id, customer_id: t.customer_id, visibility: 'INTERNAL', author_kind: 'STAFF', author_email: who.email, author_name: who.name, body: note, redacted_count: 0, sent_at: now });
  Db.update('Tickets', t.id, { last_message_at: now });
  Audit.record(who, { ticketId: t.id, action: 'note_added', summary: who.name + ' added an internal note.', after: { messageId: m.id } });
  return { id: t.id, messageId: m.id };
});
