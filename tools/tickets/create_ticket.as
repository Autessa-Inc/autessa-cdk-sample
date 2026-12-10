// Open a ticket. A customer always opens it for themselves; staff name the customer by email.
// The text is cleaned of card numbers and similar data before anything is stored. Routing, the team and the SLA due
// times are set right after, by route_new_ticket (a trigger on Tickets).
main(function (who) {
  const subject = Redact.text(Input.text('subject', { required: true, max: 120, label: 'Subject' }));
  const description = Redact.text(Input.text('description', { required: true, max: 8000, label: 'Description' }));
  const category = Input.text('category', { oneOf: CATEGORIES, label: 'Category' }) || 'OTHER';

  let customer;
  let priority = 'NORMAL';
  if (who.kind === 'customer') {
    customer = { id: who.customerId, account_id: who.accountId, display_name: who.name, email: who.email };
  } else {
    const email = Input.email('customerEmail', { required: true, label: 'Customer email' });
    customer = Db.one('Customers', [Db.eq('email', email)]);
    if (!customer) fail('NOT_FOUND', 'We could not find a customer with that email.');
    priority = Input.text('priority', { oneOf: PRIORITIES, label: 'Priority' }) || 'NORMAL';
  }

  const now = Dates.now();
  const ticket = Db.insert('Tickets', {
    customer_id: customer.id, account_id: customer.account_id || null, subject: subject.text, category: category,
    status: 'NEW', priority: priority, channel: who.kind === 'customer' ? 'PORTAL' : 'STAFF', opened_at: now, last_message_at: now, sla_state: 'ON_TRACK',
  });
  const fromCustomer = who.kind === 'customer';
  const message = { ticket_id: ticket.id, customer_id: customer.id, visibility: 'PUBLIC', author_kind: fromCustomer ? 'CUSTOMER' : 'STAFF', author_name: who.name, body: description.text, redacted_count: subject.count + description.count, sent_at: now };
  // Row security hides author_email from customers, so a customer's own message leaves it empty.
  if (!fromCustomer) message.author_email = who.email;
  Db.insert('Messages', message);

  // Staff record that they opened it. A customer's ticket is recorded by route_new_ticket, which runs as the desk.
  if (!fromCustomer) {
    Audit.record(who, { ticketId: ticket.id, action: 'ticket_created', summary: who.name + ' opened the ticket for ' + (customer.display_name || customer.email) + ', priority ' + Labels.word(priority) + '.', after: { status: 'NEW', priority: priority, category: category } });
  }
  return { id: ticket.id, status: 'NEW', redacted: subject.count + description.count };
});
