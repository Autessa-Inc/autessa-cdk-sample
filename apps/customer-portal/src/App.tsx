import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { callTool, ToolError, type Article, type PortalSettings } from './api';
import { Home } from './Home';
import { MyTickets } from './MyTickets';
import { OpenTicket } from './OpenTicket';
import { TicketView } from './TicketView';
import { Dialog } from './ui';

/** Screens by address, so the browser's back button works: #/ (home), #/new, #/tickets, #/tickets/12. */
type Route = { screen: 'home' } | { screen: 'new' } | { screen: 'tickets' } | { screen: 'ticket'; id: number };

function routeFromHash(): Route {
  const h = window.location.hash;
  const m = /^#\/tickets\/(\d+)$/.exec(h);
  if (m) return { screen: 'ticket', id: Number(m[1]) };
  if (h === '#/tickets') return { screen: 'tickets' };
  if (h === '#/new') return { screen: 'new' };
  return { screen: 'home' };
}

// Shown only until the desk's own settings load (or if they can't be read).
const FALLBACK: PortalSettings = {
  companyName: 'Support',
  supportTeamName: 'Support',
  productName: '',
  logoUrl: null,
  brandColor: '',
  hours: null,
  supportEmail: null,
  welcome: 'How can we help?',
  csatQuestion: 'How did we do on this request?',
  csatThanks: 'Thank you for your feedback.',
  categories: [{ value: 'OTHER', label: 'Other' }],
};

/** The brand color from Settings, as the portal's accent. Only a plain #rrggbb color is used. */
function brandStyle(color: string): CSSProperties | undefined {
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) return undefined;
  return { '--accent': color, '--accent-hover': color, '--accent-text': color } as CSSProperties;
}

export default function App() {
  const [route, setRoute] = useState<Route>(routeFromHash());
  const [settings, setSettings] = useState<PortalSettings>(FALLBACK);
  const [signedOut, setSignedOut] = useState(false);
  const [article, setArticle] = useState<Article | null>(null);

  useEffect(() => {
    const onHash = (): void => {
      setRoute(routeFromHash());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    callTool<PortalSettings>('get_portal_settings')
      .then(setSettings)
      .catch((e) => {
        if (e instanceof ToolError && e.code === 'SIGN_IN_NEEDED') setSignedOut(true);
      });
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    document.title = settings.supportTeamName;
  }, [settings.supportTeamName]);

  /** Any screen that learns the visitor isn't signed in switches the whole portal to the sign-in prompt. */
  const onSignInNeeded = useCallback(() => setSignedOut(true), []);

  const nav = (hash: string, label: string, active: boolean) => (
    <a href={hash} className="portal-nav-link" aria-current={active ? 'page' : undefined}>{label}</a>
  );

  return (
    <div className="portal" style={brandStyle(settings.brandColor)}>
      <header className="portal-header">
        <div className="portal-header-inner">
          <a href="#/" className="portal-brand">
            {settings.logoUrl ? <img src={settings.logoUrl} alt={settings.companyName} className="portal-logo" /> : <span className="brand-mark" aria-hidden="true">{settings.companyName.charAt(0).toUpperCase()}</span>}
            <span>
              {settings.supportTeamName}
              {settings.productName ? <span className="portal-product">{settings.productName}</span> : null}
            </span>
          </a>
          {!signedOut ? (
            <nav className="portal-nav" aria-label="Portal">
              {nav('#/tickets', 'My tickets', route.screen === 'tickets' || route.screen === 'ticket')}
              <a href="#/new" className="button">Open a ticket</a>
            </nav>
          ) : null}
        </div>
      </header>

      {signedOut ? (
        <main className="portal-main">
          <section className="card signin" aria-labelledby="signin-title">
            <h1 id="signin-title">Please sign in</h1>
            <p>Sign in with the email address you use for {settings.productName || settings.companyName} to open a ticket and follow your tickets.</p>
            <div className="form-foot">
              <button type="button" className="button large" onClick={() => window.location.reload()}>Sign in</button>
            </div>
          </section>
        </main>
      ) : null}

      {!signedOut && route.screen === 'home' ? <Home settings={settings} onReadArticle={setArticle} onSignInNeeded={onSignInNeeded} /> : null}
      {!signedOut && route.screen === 'new' ? <OpenTicket settings={settings} onReadArticle={setArticle} onSignInNeeded={onSignInNeeded} /> : null}
      {!signedOut && route.screen === 'tickets' ? <MyTickets settings={settings} onSignInNeeded={onSignInNeeded} /> : null}
      {!signedOut && route.screen === 'ticket' ? <TicketView id={route.id} settings={settings} onSignInNeeded={onSignInNeeded} /> : null}

      {article ? (
        <Dialog title={article.title} onClose={() => setArticle(null)} footer={<button type="button" className="button" onClick={() => setArticle(null)}>Close</button>}>
          {article.category ? <p className="cell-sub" style={{ marginBottom: 10 }}>{article.category}</p> : null}
          <p className="prose">{article.body}</p>
        </Dialog>
      ) : null}
    </div>
  );
}
