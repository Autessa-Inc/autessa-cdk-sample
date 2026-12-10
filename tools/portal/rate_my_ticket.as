// The customer rates a solved ticket of theirs, once.
main(function (who) {
  const id = Input.int('ticketId', { required: true, label: 'Ticket' });
  const t = Db.one('Tickets', [Db.eq('id', id), Db.eq('customer_id', who.customerId)]);
  if (!t) fail('NOT_FOUND', 'We could not find that ticket.');
  if (t.status !== 'SOLVED') fail('NOT_SOLVED', 'You can rate this ticket once it is solved.');
  if (Db.one('CsatRatings', [Db.eq('ticket_id', t.id), Db.eq('customer_id', who.customerId)])) fail('ALREADY_RATED', 'You have already rated this ticket. Thank you!');
  const score = Input.int('score', { required: true, min: 1, max: 5, label: 'Rating' });
  const comment = Redact.text(Input.text('comment', { max: 2000, label: 'Comment' }) || '');
  const now = Dates.now();
  Db.insert('CsatRatings', { ticket_id: t.id, customer_id: who.customerId, score: score, comment: comment.text, rated_at: now });
  return { id: t.id, score: score, ratedAt: now };
});
