// The customer replies on their own ticket. Sensitive values are removed before the reply is stored. A trigger
// (reopen_on_customer_reply) then opens a waiting or solved ticket again, as the desk, so this tool never changes
// the ticket itself.
main(function (who) {
  const id = Input.int('ticketId', { required: true, label: 'Ticket' });
  const t = Db.one('Tickets', [Db.eq('id', id), Db.eq('customer_id', who.customerId)]);
  if (!t) fail('NOT_FOUND', 'We could not find that ticket.');
  const clean = Redact.text(Input.text('message', { required: true, max: 8000, label: 'Reply' }));
  const m = Db.insert('Messages', { ticket_id: t.id, customer_id: who.customerId, visibility: 'PUBLIC', author_kind: 'CUSTOMER', author_name: who.name, body: clean.text, redacted_count: clean.count, sent_at: Dates.now() });
  return { id: t.id, messageId: m.id, redacted: clean.count };
});
