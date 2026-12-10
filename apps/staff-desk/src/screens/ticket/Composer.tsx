// Reply to the customer or add an internal note. A saved reply or the Triage agent's suggestion can fill the box first.
import { useState } from 'react';
import { callTool, errorText, type Macro, type Message, type Priority, type Ticket } from '../../api';
import { useLoad } from '../../hooks';
import { askTriage, type Suggestion } from '../../triage';
import { Notice, PriorityBadge, word } from '../../ui';

type Mode = 'reply' | 'note';

export function Composer({ ticket, messages, onSent, onApplyPriority }: { ticket: Ticket; messages: Message[]; onSent: (text: string) => Promise<void>; onApplyPriority: (p: Priority) => Promise<void> }) {
  const [mode, setMode] = useState<Mode>('reply');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const macros = useLoad(() => callTool<{ macros: Macro[] }>('list_macros').then((d) => d.macros.filter((m) => m.active)), []);

  const act = async (label: string, fn: () => Promise<void>): Promise<void> => {
    setBusy(label);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(null);
    }
  };

  const insertMacro = (id: string) => act('macro', async () => {
    if (!id) return;
    const r = await callTool<{ text: string }>('render_macro', { macroId: id, ticketId: ticket.id });
    setText((cur) => (cur.trim() ? `${cur.trimEnd()}\n\n${r.text}` : r.text));
    setMode('reply');
  });

  const suggest = () => act('triage', async () => {
    const first = messages.find((m) => m.authorKind === 'CUSTOMER' && m.visibility === 'PUBLIC') ?? messages[0];
    const s = await askTriage(ticket, first?.body ?? '');
    setSuggestion(s);
    setText(s.reply);
    setMode('reply');
  });

  const send = (solve: boolean) => act(solve ? 'solve' : 'send', async () => {
    if (mode === 'note') {
      await callTool('add_internal_note', { ticketId: ticket.id, note: text });
      setText('');
      await onSent('Internal note added. Only your team can see it.');
      return;
    }
    const r = await callTool<{ to: string; status: string }>('reply_to_customer', { ticketId: ticket.id, message: text, solve });
    setText('');
    setSuggestion(null);
    await onSent(solve ? `Reply emailed to ${r.to} and the ticket is solved.` : `Reply emailed to ${r.to}. The ticket now waits on the customer.`);
  });

  const empty = !text.trim();
  return (
    <div className={`composer${mode === 'note' ? ' composer-note' : ''}`}>
      <div className="composer-head">
        <div className="segmented" role="radiogroup" aria-label="What you are writing">
          <button type="button" role="radio" aria-checked={mode === 'reply'} className={mode === 'reply' ? 'on' : ''} onClick={() => setMode('reply')}>Reply to customer</button>
          <button type="button" role="radio" aria-checked={mode === 'note'} className={mode === 'note' ? 'on' : ''} onClick={() => setMode('note')}>Internal note</button>
        </div>
        <div className="composer-tools">
          <label htmlFor="macro-pick" className="visually-hidden">Insert a saved reply</label>
          <select id="macro-pick" className="compact-select" value="" disabled={!!busy || !macros.data?.length} onChange={(e) => void insertMacro(e.target.value)}>
            <option value="">{macros.data?.length ? 'Insert saved reply…' : 'No saved replies'}</option>
            {macros.data?.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
          </select>
          <button type="button" className="button secondary" disabled={!!busy} onClick={() => void suggest()}>
            <span className="sparkle" aria-hidden="true">✦</span>{busy === 'triage' ? 'Thinking…' : 'Suggest a reply'}
          </button>
        </div>
      </div>
      {suggestion ? (
        <div className="suggestion">
          <span>
            Triage suggests {suggestion.priority ? <><PriorityBadge priority={suggestion.priority} /> priority and </> : null}the reply below. Check it before you send it.
          </span>
          {suggestion.priority && suggestion.priority !== ticket.priority ? (
            <button type="button" className="link-button" onClick={() => void act('priority', async () => { await onApplyPriority(suggestion.priority!); setSuggestion({ ...suggestion, priority: null }); })}>
              Set priority to {word(suggestion.priority)}
            </button>
          ) : null}
        </div>
      ) : null}
      {error ? <div className="composer-error"><Notice kind="error">{error}</Notice></div> : null}
      <label htmlFor="composer-text" className="visually-hidden">{mode === 'note' ? 'Internal note' : 'Reply'}</label>
      <textarea
        id="composer-text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={mode === 'note' ? 'Write a note for your team. Customers never see internal notes.' : `Write to ${ticket.customer?.name ?? 'the customer'}. It is sent by email and added to the conversation.`}
      />
      <div className="composer-foot">
        <span className="hint">{mode === 'note' ? 'Visible to staff only.' : `Goes to ${ticket.customer?.email ?? 'the customer'}.`}</span>
        <div className="composer-actions">
          {mode === 'reply' && ticket.status !== 'SOLVED' ? (
            <button type="button" className="button secondary" disabled={empty || !!busy} onClick={() => void send(true)}>{busy === 'solve' ? 'Sending…' : 'Send and solve'}</button>
          ) : null}
          <button type="button" className="button" disabled={empty || !!busy} onClick={() => void send(false)}>
            {busy === 'send' ? 'Saving…' : mode === 'note' ? 'Add note' : 'Send reply'}
          </button>
        </div>
      </div>
    </div>
  );
}
