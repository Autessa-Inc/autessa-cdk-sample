// Runs every three minutes (schedule CheckSupportMailbox), as the deploying user, and when an admin chooses Check now.
// Each unread email in the support mailbox:
// - joins its ticket as a reply when its subject has the ticket's reference ([QF-1042]) or it is in the ticket's email
//   thread, and the sender is that ticket's customer or someone at the same account;
// - otherwise opens a new ticket for the sender, found by email or added under the account their email domain belongs
//   to (or "Unassigned account" when no account has that domain).
// Card numbers and similar data are removed before anything is stored. Routing, SLA timers and reopening run as for
// any ticket (the table triggers). The email is then marked read and filed. An email already added is never added
// twice, so a check that stops halfway is safe to run again.
const UNASSIGNED = 'Unassigned account';

function sameCustomer(t, sender) {
  const c = Db.one('Customers', [Db.eq('id', t.customer_id)]);
  if (c && c.email === sender.email) return true;
  const s = Db.one('Customers', [Db.eq('email', sender.email)]);
  return !!(s && t.account_id && s.account_id === t.account_id);
}

function ticketFor(m, sender) {
  const ref = Email.refIn(m.subject);
  if (ref) {
    const t = Db.one('Tickets', [Db.eq('id', ref)]);
    if (t && sameCustomer(t, sender)) return t;
  }
  if (m.threadId) {
    const t = Db.one('Tickets', [Db.eq('email_thread_id', m.threadId)]);
    if (t && sameCustomer(t, sender)) return t;
  }
  return null;
}

function customerFor(sender) {
  const existing = Db.one('Customers', [Db.eq('email', sender.email)]);
  if (existing) return { row: existing, isNew: false };
  const domain = sender.email.split('@')[1];
  let account = Db.one('Accounts', [Db.eq('domain', domain)]);
  if (!account) account = Db.one('Accounts', [Db.eq('name', UNASSIGNED)]) || Db.insert('Accounts', { name: UNASSIGNED, tier: 'STANDARD', credit_balance_cents: 0 });
  const row = Db.insert('Customers', { email: sender.email, display_name: sender.name || sender.email, account_id: account.id });
  return { row: row, isNew: true, account: account };
}

main(function (who) {
  const box = Mail.box();
  if (!box) return { linked: false, read: 0, created: [], added: [], skipped: 0 };
  const now = Dates.now();
  const list = Mail.unread(box, 25);
  Settings.put('mailbox_last_checked_at', now);
  if (list.error) {
    console.log('mailbox check failed: ' + list.error);
    const why = 'We couldn\'t read ' + box.address + '. Its connection in Autessa may have stopped working; reconnect it there.';
    Settings.put('mailbox_last_error', why);
    return { linked: true, read: 0, created: [], added: [], skipped: 0, problem: why };
  }
  if (Settings.get('mailbox_last_error')) Settings.put('mailbox_last_error', '');

  const out = { linked: true, read: 0, created: [], added: [], skipped: 0 };
  list.messages.forEach(function (m) {
    out.read++;
    const sender = Email.address(m.from);
    const ours = !sender.email || sender.email === box.address || Db.one('StaffMembers', [Db.eq('email', sender.email || '')]);
    if (ours || Db.one('Messages', [Db.eq('email_message_id', m.id)])) {
      out.skipped++;
      Mail.done(box, m.id);
      return;
    }
    const subject = Redact.text(String(m.subject || '').trim().slice(0, 120) || '(no subject)');
    const body = Redact.text((Email.newPart(m.body) || '(The email had no text.)').slice(0, 8000));
    const redacted = subject.count + body.count;
    const at = Dates.now();
    const t = ticketFor(m, sender);

    if (t) {
      const c = Db.one('Customers', [Db.eq('email', sender.email)]) || Db.one('Customers', [Db.eq('id', t.customer_id)]);
      Db.insert('Messages', { ticket_id: t.id, customer_id: t.customer_id, visibility: 'PUBLIC', author_kind: 'CUSTOMER', author_name: (c && c.display_name) || sender.name || sender.email, body: body.text, redacted_count: redacted, email_message_id: m.id, sent_at: at });
      const changes = { email_reply_to_id: m.id, last_message_at: at };
      if (!t.email_thread_id && m.threadId) changes.email_thread_id = m.threadId;
      Db.update('Tickets', t.id, changes);
      Audit.record(who, { ticketId: t.id, action: 'email_reply_received', summary: ((c && c.display_name) || sender.email) + ' replied by email' + (redacted ? '; ' + redacted + ' sensitive value' + (redacted === 1 ? ' was' : 's were') + ' removed before storing.' : '.'), after: { email_reply_to_id: m.id } });
      out.added.push(t.id);
    } else {
      const found = customerFor(sender);
      const customer = found.row;
      const ticket = Db.insert('Tickets', {
        customer_id: customer.id, account_id: customer.account_id || null, subject: subject.text, category: 'OTHER', status: 'NEW', priority: 'NORMAL', channel: 'EMAIL',
        email_thread_id: m.threadId || null, email_reply_to_id: m.id, opened_at: at, last_message_at: at, sla_state: 'ON_TRACK',
      });
      Db.insert('Messages', { ticket_id: ticket.id, customer_id: customer.id, visibility: 'PUBLIC', author_kind: 'CUSTOMER', author_name: customer.display_name || sender.email, body: body.text, redacted_count: redacted, email_message_id: m.id, sent_at: at });
      if (found.isNew) {
        Audit.record(who, { ticketId: ticket.id, action: 'customer_added_from_email', summary: 'Added ' + sender.email + ' as a customer of ' + found.account.name + ' from their email.', after: { email: sender.email, account_id: found.account.id } });
      }
      if (redacted) Audit.record(who, { ticketId: ticket.id, action: 'email_redacted', summary: redacted + ' sensitive value' + (redacted === 1 ? ' was' : 's were') + ' removed from the email before storing.' });
      out.created.push(ticket.id);
    }
    Mail.done(box, m.id);
  });
  return out;
});
