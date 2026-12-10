// Open a ticket for a customer, for example after a phone call. Routing and SLA targets are set automatically.
import { useState } from 'react';
import { callTool, CATEGORIES, errorText } from '../api';
import { Notice, Panel, word } from '../ui';

export function CreateTicket({ onClose, onCreated }: { onClose: () => void; onCreated: (id: number) => void }) {
  const [customerEmail, setCustomerEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('OTHER');
  const [priority, setPriority] = useState('NORMAL');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (): Promise<void> => {
    setBusy(true);
    setError('');
    try {
      const r = await callTool<{ id: number }>('create_ticket', { customerEmail, subject, description, category, priority });
      onCreated(r.id);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel
      title="New ticket"
      onClose={onClose}
      footer={<>
        <button type="button" className="button secondary" onClick={onClose}>Cancel</button>
        <button type="button" className="button" disabled={busy || !customerEmail.trim() || !subject.trim() || !description.trim()} onClick={() => void submit()}>{busy ? 'Opening…' : 'Open ticket'}</button>
      </>}
    >
      {error ? <Notice kind="error">{error}</Notice> : null}
      <p className="hint panel-intro">The ticket is routed to a team and given SLA targets as soon as it is opened.</p>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="nt-email">Customer email</label>
          <input id="nt-email" type="email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} placeholder="name@company.com" autoFocus />
        </div>
        <div className="field">
          <label htmlFor="nt-category">Category</label>
          <select id="nt-category" value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{word(c)}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="nt-priority">Priority</label>
          <select id="nt-priority" value={priority} onChange={(e) => setPriority(e.target.value)}>
            {['URGENT', 'HIGH', 'NORMAL', 'LOW'].map((p) => <option key={p} value={p}>{word(p)}</option>)}
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="nt-subject">Subject</label>
        <input id="nt-subject" value={subject} maxLength={120} onChange={(e) => setSubject(e.target.value)} placeholder="A short summary of the problem" />
      </div>
      <div className="field">
        <label htmlFor="nt-description">What happened</label>
        <textarea id="nt-description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="In the customer's words. Card numbers and similar details are removed automatically." />
      </div>
    </Panel>
  );
}
