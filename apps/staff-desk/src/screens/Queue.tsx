// One queue of tickets, with search and a panel to open a new ticket.
import { useMemo, useState } from 'react';
import type { Profile, Ticket } from '../api';
import { go } from '../hooks';
import { inQueue, type Queue as QueueDef } from '../queues';
import { Notice } from '../ui';
import { CreateTicket } from './CreateTicket';
import { TicketTable } from './TicketTable';

export function Queue({ queue, tickets, me, search, creating, onCloseCreate, onCreated }: {
  queue: QueueDef; tickets: Ticket[]; me: Profile; search: string; creating: boolean; onCloseCreate: () => void; onCreated: () => Promise<void>;
}) {
  const [created, setCreated] = useState<number | null>(null);
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((t) => inQueue(t, queue.key, me) && (!q || [t.subject, t.customer?.name, t.customer?.email, t.account?.name, `#${t.id}`, String(t.id)].some((v) => (v ?? '').toLowerCase().includes(q))));
  }, [tickets, queue, me, search]);

  return (
    <div className="content stack">
      {creating ? (
        <CreateTicket
          onClose={onCloseCreate}
          onCreated={async (id) => {
            onCloseCreate();
            setCreated(id);
            await onCreated();
          }}
        />
      ) : null}
      {created ? (
        <Notice kind="success">
          Ticket #{created} is open and has been routed. <button type="button" className="link-button" onClick={() => go(`tickets/${created}`)}>Open it</button>
        </Notice>
      ) : null}
      <TicketTable
        tickets={shown}
        empty={search.trim() ? 'No tickets in this queue match your search. Try other words or another queue.' : queue.empty}
        onOpen={(t) => go(`tickets/${t.id}`)}
        initialSort={queue.key === 'solved' ? { key: 'updatedAt', desc: true } : undefined}
      />
    </div>
  );
}
