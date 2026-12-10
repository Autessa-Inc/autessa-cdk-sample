// One of the signed-in customer's tickets with its public conversation. Two locks keep internal notes out: this tool
// asks only for PUBLIC messages, and row security never shows a customer an INTERNAL one.
main(function (who) {
  const id = Input.int('ticketId', { required: true, label: 'Ticket' });
  const t = Db.one('Tickets', [Db.eq('id', id), Db.eq('customer_id', who.customerId)]);
  if (!t) fail('NOT_FOUND', 'We could not find that ticket.');
  const messages = Db.all('Messages', [Db.eq('ticket_id', t.id), Db.eq('visibility', 'PUBLIC')]).map(function (m) {
    return { id: m.id, fromYou: m.author_kind === 'CUSTOMER', authorName: m.author_kind === 'CUSTOMER' ? (m.author_name || 'You') : (m.author_name || 'Support'), body: m.body, sentAt: Dates.of(m, 'sent_at') };
  });
  const rating = Db.one('CsatRatings', [Db.eq('ticket_id', t.id), Db.eq('customer_id', who.customerId)]);
  return {
    ticket: { id: t.id, subject: t.subject, category: t.category, status: t.status, openedAt: Dates.of(t, 'opened_at'), lastMessageAt: t.last_message_at || null },
    messages: messages,
    rating: rating ? { score: rating.score, comment: rating.comment || '', ratedAt: rating.rated_at } : null,
    canRate: t.status === 'SOLVED' && !rating,
  };
});
