// Credits waiting for a team lead. Approving applies the credit; declining needs a reason the requester will see.
import { useState } from 'react';
import { callTool } from '../api';
import { go, useAction, useLoad } from '../hooks';
import { Dialog, formatDate, money, Notice, PageHeader, SortableTable, TierBadge, type Column } from '../ui';

interface Pending {
  id: number;
  account: { id: number; name: string; tier: string } | null;
  ticketId: number | null;
  amountCents: number;
  reason: string;
  requestedBy: string;
  requestedAt: string | null;
  yours: boolean;
}

export function Credits({ onChanged }: { onChanged: () => Promise<void> }) {
  const list = useLoad(() => callTool<{ credits: Pending[] }>('list_pending_credits').then((d) => d.credits), []);
  const action = useAction();
  const [declining, setDeclining] = useState<Pending | null>(null);
  const [note, setNote] = useState('');

  const done = async (): Promise<void> => {
    await Promise.all([list.reload(), onChanged()]);
  };
  const approve = (c: Pending) => action.run(`approve-${c.id}`, async () => {
    await callTool('approve_credit', { creditId: c.id });
    await done();
    return `Approved ${money(c.amountCents)} for ${c.account?.name ?? 'the account'}. It has been applied.`;
  });
  const decline = (c: Pending) => action.run(`decline-${c.id}`, async () => {
    await callTool('decline_credit', { creditId: c.id, note });
    setDeclining(null);
    setNote('');
    await done();
    return `Declined ${money(c.amountCents)} for ${c.account?.name ?? 'the account'}. Nothing was applied.`;
  });

  const columns: Column<Pending>[] = [
    { key: 'requestedAt', label: 'Requested', render: (c) => <span className="cell-sub">{formatDate(c.requestedAt)}</span>, sortValue: (c) => c.requestedAt ?? '' },
    { key: 'account', label: 'Account', render: (c) => c.account ? <span className="cell-customer"><button type="button" className="link-button" onClick={() => go(`accounts/${c.account!.id}`)}>{c.account.name}</button><TierBadge tier={c.account.tier} /></span> : '', sortValue: (c) => c.account?.name ?? '' },
    { key: 'amount', label: 'Amount', render: (c) => <strong>{money(c.amountCents)}</strong>, sortValue: (c) => c.amountCents },
    { key: 'reason', label: 'Reason', render: (c) => <span className="wrap-cell">{c.reason}</span>, sortValue: (c) => c.reason },
    { key: 'ticket', label: 'Ticket', render: (c) => c.ticketId ? <button type="button" className="link-button" onClick={() => go(`tickets/${c.ticketId}`)}>#{c.ticketId}</button> : '', sortValue: (c) => c.ticketId ?? 0 },
    { key: 'requestedBy', label: 'Requested by', render: (c) => <span className="cell-sub">{c.yours ? 'You' : c.requestedBy}</span>, sortValue: (c) => c.requestedBy },
    {
      key: 'actions',
      label: 'Decision',
      render: (c) => (
        <span className="row-actions">
          <button type="button" className="button" disabled={c.yours || !!action.busy} title={c.yours ? 'You asked for this credit, so another team lead needs to approve it.' : undefined} onClick={() => void approve(c)}>Approve</button>
          <button type="button" className="button secondary" disabled={!!action.busy} onClick={() => setDeclining(c)}>Decline</button>
        </span>
      ),
      sortValue: (c) => (c.yours ? 1 : 0),
    },
  ];

  return (
    <div className="content stack">
      <PageHeader title="Credits awaiting approval" intro="Credits above the approval limit wait here for a team lead. You can't approve a credit you asked for." />
      {action.result ? <Notice kind={action.result.kind}>{action.result.text}</Notice> : null}
      {list.error ? <Notice kind="error">{list.error}</Notice> : null}
      {list.data?.some((c) => c.yours) ? <Notice kind="info">Credits you asked for are listed so you can see where they are; another team lead approves them.</Notice> : null}
      {list.data ? <SortableTable rows={list.data} columns={columns} initialSort={{ key: 'requestedAt', desc: false }} empty="No credits are waiting for approval." /> : !list.error ? <p className="loading">Loading credits…</p> : null}
      {declining ? (
        <Dialog
          title={`Decline ${money(declining.amountCents)} for ${declining.account?.name ?? 'this account'}`}
          onClose={() => setDeclining(null)}
          footer={<>
            <button type="button" className="button secondary" onClick={() => setDeclining(null)}>Cancel</button>
            <button type="button" className="button" disabled={!note.trim() || !!action.busy} onClick={() => void decline(declining)}>Decline credit</button>
          </>}
        >
          <div className="field">
            <label htmlFor="decline-note">Reason</label>
            <textarea id="decline-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="The requester sees this, and it is kept in the audit trail." style={{ minHeight: 80 }} autoFocus />
          </div>
        </Dialog>
      ) : null}
    </div>
  );
}
