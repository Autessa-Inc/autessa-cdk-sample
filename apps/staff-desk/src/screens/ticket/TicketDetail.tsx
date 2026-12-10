// One ticket: the conversation and composer on the left, its properties on the right, the activity timeline below.
import { useCallback } from 'react';
import { callTool, type ActivityEvent, type Message, type Priority, type Profile, type Ticket } from '../../api';
import { useAction, useLoad } from '../../hooks';
import { Notice, PriorityBadge, SlaBadge, StatusBadge, TimeAgo } from '../../ui';
import { Activity } from './Activity';
import { Composer } from './Composer';
import { Properties } from './Properties';
import { Thread } from './Thread';

export function TicketDetail({ id, me, onChanged }: { id: number; me: Profile; onChanged: () => Promise<void> }) {
  const detail = useLoad(() => callTool<{ ticket: Ticket; messages: Message[] }>('get_ticket', { ticketId: id }), [id]);
  const activity = useLoad(() => callTool<{ events: ActivityEvent[] }>('list_ticket_activity', { ticketId: id }).then((d) => d.events), [id]);
  const action = useAction();

  const refresh = useCallback(async () => {
    await Promise.all([detail.reload(), activity.reload(), onChanged()]);
  }, [detail, activity, onChanged]);

  // Every change reloads the ticket, its timeline and the queues, so counts stay right.
  const run = async (label: string, fn: () => Promise<string>): Promise<boolean> => {
    const ok = await action.run(label, fn);
    if (ok) await refresh();
    return ok;
  };

  if (detail.error && !detail.data) return <div className="content"><Notice kind="error">{detail.error}</Notice></div>;
  if (!detail.data) return <p className="loading content">Loading ticket…</p>;
  const { ticket, messages } = detail.data;

  return (
    <div className="detail">
      <div className="detail-main">
        <div className="detail-head">
          <h1>{ticket.subject}</h1>
          <div className="meta">
            <span className="cell-id">#{ticket.id}</span>
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
            <SlaBadge state={ticket.slaState} />
            <span>Opened <TimeAgo iso={ticket.openedAt} /> {ticket.channel === 'STAFF' ? 'by staff' : ticket.channel === 'EMAIL' ? 'by email' : 'in the portal'}</span>
          </div>
        </div>
        {action.result ? <Notice kind={action.result.kind}>{action.result.text}</Notice> : null}
        <Thread messages={messages} />
        <Composer
          ticket={ticket}
          messages={messages}
          onSent={async (text) => { await run('sent', async () => text); }}
          onApplyPriority={async (p: Priority) => {
            await run('priority', async () => {
              await callTool('set_ticket_priority', { ticketId: ticket.id, priority: p });
              return 'Priority changed as Triage suggested. SLA targets were updated.';
            });
          }}
        />
        <Activity events={activity.data} error={activity.error} />
      </div>
      <Properties ticket={ticket} me={me} run={run} busy={action.busy} />
    </div>
  );
}
