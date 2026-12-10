// Credit the ticket's account. Small credits apply now; larger ones wait for a team lead (the threshold is a setting).
import { useState } from 'react';
import { callTool, errorText, type Ticket } from '../../api';
import { Dialog, money, Notice } from '../../ui';

export function IssueCredit({ ticket, onClose, onDone }: { ticket: Ticket; onClose: () => void; onDone: (text: string) => Promise<void> }) {
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const cents = Math.round(Number(amount) * 100);
  const valid = Number.isFinite(cents) && cents > 0 && reason.trim().length > 0;

  const submit = async (): Promise<void> => {
    if (!ticket.account) return;
    setBusy(true);
    setError('');
    try {
      const r = await callTool<{ status: string; thresholdCents: number }>('request_credit', { accountId: ticket.account.id, amountCents: cents, reason, ticketId: ticket.id });
      await onDone(
        r.status === 'APPLIED'
          ? `A credit of ${money(cents)} was applied to ${ticket.account.name}.`
          : `A credit of ${money(cents)} is above the ${money(r.thresholdCents)} approval limit, so it is waiting for a team lead to approve it.`,
      );
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      title={`Issue a credit to ${ticket.account?.name ?? 'this account'}`}
      onClose={onClose}
      footer={<>
        <button type="button" className="button secondary" onClick={onClose}>Cancel</button>
        <button type="button" className="button" disabled={!valid || busy} onClick={() => void submit()}>{busy ? 'Saving…' : 'Issue credit'}</button>
      </>}
    >
      {error ? <Notice kind="error">{error}</Notice> : null}
      <div className="field">
        <label htmlFor="credit-amount">Amount (USD)</label>
        <input id="credit-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="25.00" autoFocus />
        <p className="hint">Credits above the approval limit wait for a team lead. You can't approve your own credit.</p>
      </div>
      <div className="field">
        <label htmlFor="credit-reason">Reason</label>
        <textarea id="credit-reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why, for the approver and the audit trail" style={{ minHeight: 80 }} />
      </div>
    </Dialog>
  );
}
