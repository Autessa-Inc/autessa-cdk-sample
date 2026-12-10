// My tickets: every ticket the customer opened. Each column sorts; a row opens the ticket.
import { useEffect, useState } from 'react';
import { callTool, errorText, ToolError, type MyTicket, type PortalSettings } from './api';
import { categoryLabel, CustomerStatus, customerStatusOrder, formatDate, Notice, SortableTable, TimeAgo, type Column } from './ui';

export function MyTickets({ settings, onSignInNeeded }: { settings: PortalSettings; onSignInNeeded: () => void }) {
  const [tickets, setTickets] = useState<MyTicket[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    callTool<{ tickets: MyTicket[] }>('my_tickets')
      .then((r) => setTickets(r.tickets))
      .catch((e) => {
        if (e instanceof ToolError && e.code === 'SIGN_IN_NEEDED') onSignInNeeded();
        else setError(errorText(e));
      });
  }, [onSignInNeeded]);

  const columns: Column<MyTicket>[] = [
    { key: 'id', label: '#', width: '72px', render: (t) => <span className="cell-id">#{t.id}</span>, sortValue: (t) => t.id },
    { key: 'subject', label: 'Subject', render: (t) => <span className="ticket-subject" title={t.subject}>{t.subject}</span>, sortValue: (t) => t.subject },
    { key: 'category', label: 'Category', render: (t) => <span className="cell-sub">{categoryLabel(t.category, settings.categories)}</span>, sortValue: (t) => categoryLabel(t.category, settings.categories) },
    { key: 'status', label: 'Status', render: (t) => <CustomerStatus status={t.status} />, sortValue: (t) => customerStatusOrder(t.status) },
    { key: 'openedAt', label: 'Opened', render: (t) => <span className="cell-sub">{formatDate(t.openedAt)}</span>, sortValue: (t) => t.openedAt ?? '' },
    { key: 'lastMessageAt', label: 'Last update', render: (t) => <span className="cell-sub"><TimeAgo iso={t.lastMessageAt ?? t.openedAt} /></span>, sortValue: (t) => t.lastMessageAt ?? t.openedAt ?? '' },
  ];

  return (
    <main className="portal-main">
      <div className="section-head">
        <div>
          <h1 className="page-title">My tickets</h1>
          <p>Open a ticket to see the conversation and reply. Tickets waiting on you are listed first.</p>
        </div>
        <a href="#/new" className="button">Open a ticket</a>
      </div>
      {error ? <Notice kind="error">{error}</Notice> : null}
      {tickets === null && !error ? <p className="loading">Loading your tickets…</p> : null}
      {tickets !== null ? (
        <SortableTable
          rows={tickets}
          columns={columns}
          initialSort={{ key: 'status', desc: false }}
          onOpen={(t) => { window.location.hash = `#/tickets/${t.id}`; }}
          empty={<>You haven't opened any tickets yet. <a href="#/new">Open a ticket</a></>}
        />
      ) : null}
    </main>
  );
}
