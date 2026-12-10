// Email the customer and add the reply to the conversation. The first reply meets the first-response target; the
// ticket then waits on the customer, or is solved when the agent says so. If the email fails, nothing changes.
//
// With a support mailbox linked, the reply goes from it: in the customer's own email thread when the ticket came by
// email (so their mail app keeps one conversation), otherwise as a new email whose subject carries the ticket's
// reference ([QF-1042]), so their reply finds its way back. With no mailbox, Autessa sends it. Internal notes are a
// different tool (add_internal_note) and are never emailed.
main(function (who) {
  const t = Scope.ticket(who, Input.int('ticketId', { required: true, label: 'Ticket' }));
  const message = Input.text('message', { required: true, max: 8000, label: 'Reply' });
  const solve = Input.bool('solve') === true;
  const customer = Db.get('Customers', t.customer_id, 'customer');
  const body = message + '\n\n' + Settings.get('support_team_name') + '\nReference: ' + Email.ref(t.id);

  const box = Mail.box();
  let sentFrom = null;
  if (box) {
    const ok = t.email_reply_to_id ? Mail.reply(box, t.email_reply_to_id, body) : Mail.send(box, customer.email, Email.replySubject(t), body);
    if (!ok) fail('EMAIL_FAILED', 'The email could not be sent from ' + box.address + ', so nothing was changed. Check the support mailbox in Settings, then try again.');
    sentFrom = box.address;
  } else {
    const raw = tools.invokeById(SEND_EMAIL_TOOL, JSON.stringify({ to: customer.email, subject: Email.replySubject(t), body: body }));
    const sent = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const result = sent && sent.result !== undefined ? (typeof sent.result === 'string' ? JSON.parse(sent.result) : sent.result) : sent;
    if (!result || result.success === false || result.error) fail('EMAIL_FAILED', 'The email could not be sent, so nothing was changed. Please try again.');
  }

  const now = Dates.now();
  const m = Db.insert('Messages', { ticket_id: t.id, customer_id: t.customer_id, visibility: 'PUBLIC', author_kind: 'STAFF', author_email: who.email, author_name: who.name, body: message, redacted_count: 0, sent_at: now });
  const changes = { status: solve ? 'SOLVED' : 'WAITING', last_message_at: now };
  if (!t.first_responded_at) changes.first_responded_at = now;
  if (!t.assignee_email && who.role !== 'automation') changes.assignee_email = who.email;
  const c = Tickets.change(t, changes);
  Audit.record(who, {
    ticketId: t.id, action: solve ? 'replied_and_solved' : 'replied',
    summary: who.name + ' replied to the customer' + (sentFrom ? ' from ' + sentFrom : '') + (solve ? ' and solved the ticket.' : '; the ticket is waiting on the customer.'),
    before: c.before, after: c.after,
  });
  return { id: t.id, messageId: m.id, to: customer.email, from: sentFrom, inThread: !!(box && t.email_reply_to_id), status: changes.status, slaState: c.after.sla_state || t.sla_state };
});
