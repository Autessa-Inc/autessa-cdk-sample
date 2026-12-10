// Runs when a customer adds a message (trigger OnCustomerReply). A waiting or solved ticket opens again; any ticket
// records when it last heard from the customer. A ticket's first message (when it is opened) changes nothing else.
main(function (who) {
  const m = Db.get('Messages', Input.int('messageId', { required: true, label: 'Message' }), 'message');
  if (m.author_kind !== 'CUSTOMER') return { skipped: true };
  const t = Db.get('Tickets', m.ticket_id, 'ticket');
  const changes = { last_message_at: Dates.of(m, 'sent_at') };
  const reopen = t.status === 'WAITING' || t.status === 'SOLVED';
  if (reopen) changes.status = 'OPEN';
  const c = Tickets.change(t, changes);
  if (reopen) {
    const customer = Db.one('Customers', [Db.eq('id', t.customer_id)]);
    Audit.record(who, { ticketId: t.id, action: 'reopened_by_customer', summary: (customer ? customer.display_name || customer.email : 'The customer') + ' replied, so the ticket opened again (was ' + Labels.status(t.status) + ').', before: c.before, after: c.after });
  }
  return { id: t.id, status: reopen ? 'OPEN' : t.status };
});
