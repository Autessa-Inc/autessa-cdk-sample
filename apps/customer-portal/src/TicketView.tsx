// One ticket: the public conversation, a reply box, and a rating once it is solved. Internal notes never reach here:
// get_my_ticket asks only for public messages, and row security hides internal ones from customers anyway.
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { callTool, errorText, ToolError, type PortalSettings, type TicketDetail } from './api';
import { REDACTED_NOTE } from './OpenTicket';
import { categoryLabel, CustomerStatus, formatDate, Notice } from './ui';

const SCORES = [
  { score: 1, label: 'Poor' },
  { score: 2, label: 'Fair' },
  { score: 3, label: 'Okay' },
  { score: 4, label: 'Good' },
  { score: 5, label: 'Great' },
];

export function TicketView({ id, settings, onSignInNeeded }: { id: number; settings: PortalSettings; onSignInNeeded: () => void }) {
  const [detail, setDetail] = useState<TicketDetail | null>(null);
  const [error, setError] = useState('');

  const handle = useCallback((e: unknown): string => {
    if (e instanceof ToolError && e.code === 'SIGN_IN_NEEDED') onSignInNeeded();
    return errorText(e);
  }, [onSignInNeeded]);

  const load = useCallback(async () => {
    try {
      setDetail(await callTool<TicketDetail>('get_my_ticket', { ticketId: id }));
      setError('');
    } catch (e) {
      setError(handle(e));
    }
  }, [id, handle]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <main className="portal-main narrow">
      <a href="#/tickets" className="back-link">← My tickets</a>
      {error ? <Notice kind="error">{error}</Notice> : null}
      {!detail && !error ? <p className="loading">Loading ticket #{id}…</p> : null}
      {detail ? (
        <>
          <div className="ticket-head">
            <h1 className="page-title">{detail.ticket.subject}</h1>
            <div className="ticket-meta">
              <CustomerStatus status={detail.ticket.status} />
              <span>#{detail.ticket.id}</span>
              <span>{categoryLabel(detail.ticket.category, settings.categories)}</span>
              <span>Opened {formatDate(detail.ticket.openedAt)}</span>
            </div>
          </div>
          {detail.canRate ? <RateCard id={id} settings={settings} onRated={load} handle={handle} /> : null}
          {detail.rating ? <Notice kind="success">You rated this {detail.rating.score}/5. {settings.csatThanks}</Notice> : null}
          <ol className="conversation" aria-label="Conversation">
            {detail.messages.map((m) => (
              <li key={m.id} className={`bubble ${m.fromYou ? 'bubble-you' : 'bubble-us'}`}>
                <div className="bubble-head">
                  <strong>{m.fromYou ? 'You' : m.authorName}</strong>
                  {!m.fromYou ? <span className="bubble-tag">{settings.companyName} support</span> : null}
                  <time dateTime={m.sentAt ?? undefined}>{formatDate(m.sentAt)}</time>
                </div>
                <p className="prose">{m.body}</p>
              </li>
            ))}
          </ol>
          <ReplyBox id={id} solved={detail.ticket.status === 'SOLVED'} onSent={load} handle={handle} />
        </>
      ) : null}
    </main>
  );
}

function ReplyBox({ id, solved, onSent, handle }: { id: number; solved: boolean; onSent: () => Promise<void>; handle: (e: unknown) => string }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'error' | 'success' | 'info'; text: string } | null>(null);

  const send = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const r = await callTool<{ redacted: number }>('reply_to_my_ticket', { ticketId: id, message: text });
      setText('');
      await onSent();
      setNotice(r.redacted > 0 ? { kind: 'info', text: `Your reply was sent. ${REDACTED_NOTE}` } : { kind: 'success', text: 'Your reply was sent. We will get back to you by email.' });
    } catch (err) {
      setNotice({ kind: 'error', text: handle(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card reply" onSubmit={send}>
      <label htmlFor="reply">Reply</label>
      {solved ? <p className="hint reply-hint">This ticket is solved. If you reply, it opens again and we'll take another look.</p> : null}
      {notice ? <Notice kind={notice.kind}>{notice.text}</Notice> : null}
      <textarea id="reply" required maxLength={8000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write your reply. Please don't include card numbers or passwords." />
      <div className="form-foot">
        <button type="submit" className="button large" disabled={busy || !text.trim()}>{busy ? 'Sending…' : 'Send reply'}</button>
      </div>
    </form>
  );
}

function RateCard({ id, settings, onRated, handle }: { id: number; settings: PortalSettings; onRated: () => Promise<void>; handle: (e: unknown) => string }) {
  const [score, setScore] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    if (score === null) return;
    setBusy(true);
    setError('');
    try {
      await callTool('rate_my_ticket', { ticketId: id, score, comment });
      await onRated();
    } catch (err) {
      setError(handle(err));
      setBusy(false);
    }
  };

  return (
    <form className="card rate" onSubmit={submit} aria-labelledby="rate-q">
      <h2 id="rate-q">{settings.csatQuestion}</h2>
      {error ? <Notice kind="error">{error}</Notice> : null}
      <div className="score-row" role="radiogroup" aria-labelledby="rate-q">
        {SCORES.map((s) => (
          <button key={s.score} type="button" role="radio" aria-checked={score === s.score} className={`score${score === s.score ? ' chosen' : ''}`} onClick={() => setScore(s.score)}>
            <span className="score-num">{s.score}</span>
            <span className="score-label">{s.label}</span>
          </button>
        ))}
      </div>
      <div className="field">
        <label htmlFor="rate-comment">Anything else you'd like to tell us? (optional)</label>
        <textarea id="rate-comment" maxLength={2000} value={comment} onChange={(e) => setComment(e.target.value)} />
      </div>
      <div className="form-foot">
        <button type="submit" className="button large" disabled={busy || score === null}>{busy ? 'Sending…' : 'Send rating'}</button>
      </div>
    </form>
  );
}
