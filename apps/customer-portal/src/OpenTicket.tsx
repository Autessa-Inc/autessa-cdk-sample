// Open a ticket. While the customer types the subject, matching help articles appear, in case one answers it.
import { useState, type FormEvent } from 'react';
import { callTool, errorText, ToolError, type Article, type PortalSettings } from './api';
import { ArticleList, useArticleSearch } from './Articles';
import { Notice } from './ui';

export const REDACTED_NOTE = 'We removed a card number or similar sensitive detail before saving your message.';

export function OpenTicket({ settings, onReadArticle, onSignInNeeded }: { settings: PortalSettings; onReadArticle: (a: Article) => void; onSignInNeeded: () => void }) {
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState<{ id: number; redacted: number } | null>(null);
  const { articles } = useArticleSearch(subject, 4);

  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await callTool<{ id: number; redacted: number }>('create_ticket', { subject, description, category: category || undefined });
      setCreated({ id: r.id, redacted: r.redacted ?? 0 });
    } catch (err) {
      if (err instanceof ToolError && err.code === 'SIGN_IN_NEEDED') onSignInNeeded();
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  if (created) {
    return (
      <main className="portal-main narrow">
        <section className="card" aria-labelledby="created">
          <h1 id="created" className="card-title">Ticket #{created.id} is open</h1>
          <p className="card-text">Thanks for telling us. We'll reply by email, and you can follow the ticket here.</p>
          {created.redacted > 0 ? <Notice kind="info">{REDACTED_NOTE}</Notice> : null}
          <div className="form-foot gap">
            <button type="button" className="button secondary large" onClick={() => { setCreated(null); setSubject(''); setDescription(''); setCategory(''); }}>Open another</button>
            <a className="button large" href={`#/tickets/${created.id}`}>View ticket</a>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="portal-main narrow">
      <a href="#/" className="back-link">← Home</a>
      <section className="card" aria-labelledby="open-ticket">
        <div className="card-head">
          <h1 id="open-ticket" className="card-title">Open a ticket</h1>
          <p>Tell us what's going on and we'll get back to you by email. Please don't include card numbers or passwords.</p>
        </div>
        {error ? <Notice kind="error">{error}</Notice> : null}
        <form onSubmit={submit}>
          <div className="field">
            <label htmlFor="subject">Subject</label>
            <input id="subject" required maxLength={120} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="For example: notes not syncing to my phone" />
          </div>
          {articles.length ? (
            <div className="field" aria-live="polite">
              <p className="articles-label">These articles might answer it</p>
              <ArticleList articles={articles} onRead={onReadArticle} />
            </div>
          ) : null}
          <div className="field">
            <label htmlFor="category">What is it about?</label>
            <select id="category" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Choose a topic (optional)</option>
              {settings.categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="description">Details</label>
            <textarea id="description" required maxLength={8000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What happened, and what did you expect?" />
          </div>
          <div className="form-foot">
            <button type="submit" className="button large" disabled={busy}>{busy ? 'Sending…' : 'Open ticket'}</button>
          </div>
        </form>
      </section>
    </main>
  );
}
