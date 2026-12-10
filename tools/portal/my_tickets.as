// The signed-in customer's tickets, newest first. The filter is ours; row security would hide other customers'
// tickets anyway.
main(function (who) {
  const tickets = Db.all('Tickets', [Db.eq('customer_id', who.customerId)], { newestFirst: true });
  const rated = {};
  Db.all('CsatRatings', [Db.eq('customer_id', who.customerId)]).forEach(function (r) { rated[r.ticket_id] = true; });
  return {
    tickets: tickets.map(function (t) {
      return {
        id: t.id, subject: t.subject, category: t.category, status: t.status,
        openedAt: Dates.of(t, 'opened_at'), lastMessageAt: t.last_message_at || null, rated: !!rated[t.id],
      };
    }),
  };
});
