// The portal's first screen: the welcome line, a help-article search, and the two things a customer comes to do.
import { useEffect, useState } from 'react';
import { callTool, ToolError, type Article, type MyTicket, type PortalSettings } from './api';
import { daysText } from './ui';
import { ArticleList, useArticleSearch } from './Articles';

export function Home({ settings, onReadArticle, onSignInNeeded }: { settings: PortalSettings; onReadArticle: (a: Article) => void; onSignInNeeded: () => void }) {
  const [query, setQuery] = useState('');
  const { articles, searching } = useArticleSearch(query);
  const [waiting, setWaiting] = useState<number | null>(null);

  // How many tickets wait on the customer, so the home screen can say so.
  useEffect(() => {
    callTool<{ tickets: MyTicket[] }>('my_tickets')
      .then((r) => setWaiting(r.tickets.filter((t) => t.status === 'WAITING').length))
      .catch((e) => { if (e instanceof ToolError && e.code === 'SIGN_IN_NEEDED') onSignInNeeded(); });
  }, [onSignInNeeded]);

  return (
    <>
      <div className="portal-hero">
        <div className="portal-hero-inner">
          <h1>{settings.welcome}</h1>
          <p>Search our help articles, or open a ticket and we will reply by email.</p>
          {settings.hours || settings.supportEmail ? (
            <p className="portal-hours">
              {settings.hours ? <>We answer {daysText(settings.hours.days)}, {settings.hours.start} to {settings.hours.end} ({settings.hours.timeZone.replace(/_/g, ' ')}).</> : null}
              {settings.supportEmail ? <> You can also email <a href={`mailto:${settings.supportEmail}`}>{settings.supportEmail}</a>.</> : null}
            </p>
          ) : null}
          <div className="hero-search">
            <label htmlFor="help-search" className="visually-hidden">Search help articles</label>
            <input id="help-search" type="search" placeholder="Search help articles, for example: notes not syncing" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        </div>
      </div>
      <main className="portal-main">
        {query.trim().length >= 3 ? (
          <section aria-labelledby="results" aria-live="polite">
            <div className="section-head"><h2 id="results">Help articles</h2></div>
            {articles.length ? <ArticleList articles={articles} onRead={onReadArticle} /> : <p className="cell-sub">{searching ? 'Searching…' : 'No articles match. Try other words, or open a ticket.'}</p>}
          </section>
        ) : null}
        <div className="choice-grid">
          <a href="#/new" className="choice">
            <strong>Open a ticket</strong>
            <span>Tell us what's going on. We'll suggest articles as you type, and reply by email if they don't help.</span>
          </a>
          <a href="#/tickets" className="choice">
            <strong>My tickets</strong>
            <span>
              Follow your tickets and reply to us.
              {waiting ? <em className="choice-flag"> {waiting === 1 ? 'One ticket is' : `${waiting} tickets are`} waiting on you.</em> : null}
            </span>
          </a>
        </div>
      </main>
    </>
  );
}
