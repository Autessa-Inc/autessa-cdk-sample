// The ticket's properties. Each change is saved straight away by its own tool and recorded in the activity timeline.
import { useState } from 'react';
import { callTool, type Priority, type Profile, type Status, type Team, type Ticket } from '../../api';
import { go, useLoad } from '../../hooks';
import { formatDate, SlaBadge, STATUS_ORDER, statusLabel, TierBadge, word } from '../../ui';
import { IssueCredit } from './IssueCredit';

function Due({ label, due, done }: { label: string; due: string | null; done: string | null }) {
  if (!due) return null;
  const late = done ? done > due : Date.now() > new Date(due).getTime();
  return (
    <div className="prop-row">
      <span className="prop-label">{label}</span>
      <span className={`prop-value${late ? ' text-danger' : ''}`}>
        {done ? `${late ? 'Met late' : 'Met'} ${formatDate(done)}` : `${late ? 'Was due' : 'Due'} ${formatDate(due)}`}
      </span>
    </div>
  );
}

export function Properties({ ticket, me, run, busy }: { ticket: Ticket; me: Profile; run: (label: string, action: () => Promise<string>) => Promise<boolean>; busy: string | null }) {
  const lead = me.role === 'lead' || me.role === 'admin';
  const teams = useLoad(() => (lead ? callTool<{ teams: Team[] }>('list_teams').then((d) => d.teams) : Promise.resolve([] as Team[])), [lead]);
  const [crediting, setCrediting] = useState(false);
  const members = teams.data?.find((t) => t.id === ticket.team?.id)?.members.filter((m) => m.active) ?? [];

  const setStatus = (status: Status) => run('status', async () => {
    await callTool('set_ticket_status', { ticketId: ticket.id, status });
    return `Status changed to ${statusLabel(status)}.`;
  });
  const setPriority = (priority: Priority) => run('priority', async () => {
    await callTool('set_ticket_priority', { ticketId: ticket.id, priority });
    return `Priority changed to ${word(priority)}. SLA targets were updated.`;
  });
  const assign = (email?: string) => run('assign', async () => {
    const r = await callTool<{ assignee: { name: string } }>('assign_ticket', { ticketId: ticket.id, assigneeEmail: email });
    return email && email !== me.email ? `Given to ${r.assignee.name}.` : 'You have the ticket.';
  });
  const move = (teamId: number) => run('team', async () => {
    const r = await callTool<{ team: { name: string } }>('move_ticket_to_team', { ticketId: ticket.id, teamId });
    return `Moved to ${r.team.name}. It waits in their Unassigned queue.`;
  });

  return (
    <aside className="properties" aria-label="Ticket properties">
      <div className="prop-section">
        <div className="prop-title">Ticket</div>
        <div className="prop-row">
          <label htmlFor="p-status">Status</label>
          <select id="p-status" value={ticket.status} disabled={!!busy} onChange={(e) => void setStatus(e.target.value as Status)}>
            {STATUS_ORDER.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
          </select>
        </div>
        <div className="prop-row">
          <label htmlFor="p-priority">Priority</label>
          <select id="p-priority" value={ticket.priority} disabled={!!busy} onChange={(e) => void setPriority(e.target.value as Priority)}>
            {['URGENT', 'HIGH', 'NORMAL', 'LOW'].map((p) => <option key={p} value={p}>{word(p)}</option>)}
          </select>
        </div>
        <div className="prop-row">
          <label htmlFor="p-assignee">Assignee</label>
          {lead ? (
            <select id="p-assignee" value="" disabled={!!busy || !members.length} onChange={(e) => e.target.value && void assign(e.target.value)}>
              <option value="">{ticket.assignee ? ticket.assignee.name : 'Unassigned'}</option>
              {members.filter((m) => m.email !== ticket.assignee?.email).map((m) => <option key={m.id} value={m.email}>{m.name}</option>)}
            </select>
          ) : (
            <span className="prop-value">{ticket.assignee?.name ?? 'Unassigned'}</span>
          )}
        </div>
        {ticket.assignee?.email !== me.email ? (
          <div className="prop-actions"><button type="button" className="button secondary" disabled={!!busy} onClick={() => void assign()}>Take it</button></div>
        ) : null}
        <div className="prop-row">
          <label htmlFor="p-team">Team</label>
          {lead ? (
            <select id="p-team" value={ticket.team?.id ?? ''} disabled={!!busy || !teams.data} onChange={(e) => void move(Number(e.target.value))}>
              {!ticket.team ? <option value="">No team</option> : null}
              {teams.data?.filter((t) => t.active || t.id === ticket.team?.id).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          ) : (
            <span className="prop-value">{ticket.team?.name ?? 'No team'}</span>
          )}
        </div>
        <div className="prop-row"><span className="prop-label">Category</span><span className="prop-value">{word(ticket.category)}</span></div>
      </div>

      <div className="prop-section">
        <div className="prop-title">SLA</div>
        <div className="prop-row"><span className="prop-label">State</span><span className="prop-value"><SlaBadge state={ticket.slaState} /></span></div>
        <Due label="First reply" due={ticket.firstResponseDue} done={ticket.firstRespondedAt ?? ticket.resolvedAt} />
        <Due label="Resolution" due={ticket.resolutionDue} done={ticket.resolvedAt} />
      </div>

      <div className="prop-section">
        <div className="prop-title">Customer</div>
        <div className="prop-row"><span className="prop-label">Name</span><span className="prop-value">{ticket.customer?.name ?? 'Unknown'}</span></div>
        <div className="prop-row"><span className="prop-label">Email</span><span className="prop-value">{ticket.customer?.email ?? ''}</span></div>
        {ticket.account ? (
          <>
            <div className="prop-row">
              <span className="prop-label">Account</span>
              <span className="prop-value"><button type="button" className="link-button" onClick={() => go(`accounts/${ticket.account!.id}`)}>{ticket.account.name}</button></span>
            </div>
            <div className="prop-row"><span className="prop-label">Tier</span><span className="prop-value"><TierBadge tier={ticket.account.tier} /></span></div>
            <div className="prop-actions"><button type="button" className="button secondary" onClick={() => setCrediting(true)}>Issue credit</button></div>
          </>
        ) : null}
      </div>
      {crediting ? (
        <IssueCredit
          ticket={ticket}
          onClose={() => setCrediting(false)}
          onDone={async (text) => {
            setCrediting(false);
            await run('credit', async () => text);
          }}
        />
      ) : null}
    </aside>
  );
}
