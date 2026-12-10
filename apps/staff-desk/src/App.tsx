// The staff desk. The address after # picks the screen, so the browser's back button and links work:
//   #/queue/<key>   a ticket queue            #/tickets/<id>   one ticket
//   #/accounts      accounts                  #/accounts/<id>  one account
//   #/credits       credits awaiting approval #/reports        reports
//   #/admin/<page>  sla, routing, macros, team, settings
//   #/setup/<step>  the set-up guide (admins): company, team, portal, email, review
// What the sidebar offers depends on the signed-in person's role on the desk; each tool checks it again.
// Until set-up is finished, an admin who opens the desk lands in the set-up guide; "Finish later" hides it for this
// browser session and leaves a reminder above the desk.
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { callTool, errorCode, errorText, loadSetupStatus, type Profile, type SetupStatus, type Ticket } from './api';
import { go, useLoad, useRoute } from './hooks';
import { inQueue, queueOf, QUEUES } from './queues';
import { AccountDetail } from './screens/AccountDetail';
import { Accounts } from './screens/Accounts';
import { Macros } from './screens/admin/Macros';
import { RoutingRules } from './screens/admin/RoutingRules';
import { Settings } from './screens/admin/Settings';
import { SlaPolicies } from './screens/admin/SlaPolicies';
import { Team } from './screens/admin/Team';
import { Credits } from './screens/Credits';
import { Queue } from './screens/Queue';
import { Reports } from './screens/Reports';
import { GUIDE_STEPS, nextStep, SetupGuide, type GuideStep } from './screens/setup/SetupGuide';
import { Welcome } from './screens/setup/Welcome';
import { TicketDetail } from './screens/ticket/TicketDetail';
import { Avatar, Notice, roleLabel } from './ui';

const icon = (paths: ReactNode): ReactNode => (
  <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths}</svg>
);
const ICONS: Record<string, ReactNode> = {
  mine: icon(<><circle cx="8" cy="5.5" r="2.5" /><path d="M3 13.5c.8-2.4 2.7-3.5 5-3.5s4.2 1.1 5 3.5" /></>),
  team: icon(<><circle cx="5.5" cy="6" r="2" /><circle cx="11" cy="6" r="2" /><path d="M1.8 13c.6-1.9 2-2.8 3.7-2.8S8.6 11.1 9.2 13M8.8 11c.6-.5 1.3-.8 2.2-.8 1.7 0 3.1.9 3.7 2.8" /></>),
  unassigned: icon(<circle cx="8" cy="8" r="5.5" strokeDasharray="2.2 2" />),
  'at-risk': icon(<><circle cx="8" cy="8" r="5.5" /><path d="M8 5v3.2l2 1.3" /></>),
  breached: icon(<><path d="M8 2.5 14 13H2z" /><path d="M8 6.5v3M8 11.2v.1" /></>),
  solved: icon(<><circle cx="8" cy="8" r="5.5" /><path d="m5.6 8.2 1.7 1.7 3.2-3.4" /></>),
  all: icon(<path d="M3 4.5h10M3 8h10M3 11.5h10" />),
  accounts: icon(<><rect x="2.5" y="3.5" width="11" height="10" rx="1.5" /><path d="M5.5 3.5v-1h5v1M2.5 7.5h11" /></>),
  credits: icon(<><rect x="2" y="4" width="12" height="8.5" rx="1.5" /><path d="M2 7h12M4.5 10h2" /></>),
  reports: icon(<path d="M3 13V8M6.5 13V4M10 13V6.5M13.5 13V9.5" />),
  sla: icon(<><circle cx="8" cy="8.5" r="5" /><path d="M8 6v2.5h2M6.5 2h3" /></>),
  routing: icon(<><circle cx="4" cy="4" r="1.5" /><circle cx="4" cy="12" r="1.5" /><circle cx="12" cy="8" r="1.5" /><path d="M5.5 4h1.5a2 2 0 0 1 2 2v0a2 2 0 0 0 2 2M5.5 12h1.5a2 2 0 0 0 2-2v0a2 2 0 0 1 2-2" /></>),
  macros: icon(<><path d="M3 3.5h10v7H7l-3 2.5v-2.5H3z" /></>),
  people: icon(<><circle cx="8" cy="5.5" r="2.5" /><path d="M3 13.5c.8-2.4 2.7-3.5 5-3.5s4.2 1.1 5 3.5" /></>),
  settings: icon(<><circle cx="8" cy="8" r="2" /><path d="M8 1.8v2M8 12.2v2M1.8 8h2M12.2 8h2M3.6 3.6 5 5M11 11l1.4 1.4M3.6 12.4 5 11M11 5l1.4-1.4" /></>),
};

function SearchIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="4.75" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10.5 10.5 14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

const ADMIN_PAGES = [
  { key: 'sla', label: 'SLA policies', icon: 'sla' },
  { key: 'routing', label: 'Routing rules', icon: 'routing' },
  { key: 'macros', label: 'Saved replies', icon: 'macros' },
  { key: 'team', label: 'Team', icon: 'people' },
  { key: 'settings', label: 'Settings', icon: 'settings' },
];

// "Finish later" lasts for this browser session. Storage can be unavailable (private windows), so it is best effort.
const LATER_KEY = 'helpdesk.setup.later';
function readLater(): boolean {
  try { return window.sessionStorage.getItem(LATER_KEY) === '1'; } catch { return false; }
}
function writeLater(): void {
  try { window.sessionStorage.setItem(LATER_KEY, '1'); } catch { /* the reminder still shows */ }
}

export default function App() {
  const route = useRoute();
  const profile = useLoad(() => callTool<Profile>('get_staff_profile'), []);
  const [profileCode, setProfileCode] = useState('');
  const [tickets, setTickets] = useState<Ticket[] | null>(null);
  const [ticketsError, setTicketsError] = useState('');
  const [pendingCredits, setPendingCredits] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const me = profile.data;
  const lead = me?.role === 'lead' || me?.role === 'admin';
  const admin = me?.role === 'admin';
  // undefined while loading; null when it couldn't be read (the desk then works as usual).
  const [setup, setSetup] = useState<SetupStatus | null | undefined>(undefined);
  const [later, setLater] = useState(readLater);
  const loadSetup = useCallback(async () => {
    if (!admin) return;
    try {
      setSetup(await loadSetupStatus());
    } catch {
      setSetup(null);
    }
  }, [admin]);
  useEffect(() => {
    void loadSetup();
  }, [loadSetup]);

  // Remember why the profile failed, so someone not on the desk sees the setup screen instead of an error.
  useEffect(() => {
    if (!profile.error) return setProfileCode('');
    callTool('get_staff_profile').catch((e) => setProfileCode(errorCode(e)));
  }, [profile.error]);

  const loadTickets = useCallback(async () => {
    try {
      const d = await callTool<{ tickets: Ticket[] }>('list_tickets');
      setTickets(d.tickets);
      setTicketsError('');
    } catch (e) {
      setTicketsError(errorText(e));
    }
  }, []);
  const loadCredits = useCallback(async () => {
    if (!lead) return;
    try {
      const d = await callTool<{ credits: unknown[] }>('list_pending_credits');
      setPendingCredits(d.credits.length);
    } catch {
      setPendingCredits(null);
    }
  }, [lead]);
  const refresh = useCallback(async () => {
    await Promise.all([loadTickets(), loadCredits()]);
  }, [loadTickets, loadCredits]);

  useEffect(() => {
    if (me) void refresh();
  }, [me, refresh]);

  if (!me) {
    if (profile.error && profileCode === 'NOT_ALLOWED') return <Welcome message={profile.error} onStarted={async () => { go('setup/company'); await profile.reload(); }} />;
    return <div className="content">{profile.error ? <Notice kind="error">{profile.error}</Notice> : <p className="loading">Loading the help desk…</p>}</div>;
  }

  const [section, arg] = route;
  if (admin && setup === undefined) return <div className="content"><p className="loading">Loading the help desk…</p></div>;
  if (admin && setup && (section === 'setup' || (!setup.completedAt && !later))) {
    const step = (section === 'setup' && GUIDE_STEPS.some((s) => s.key === arg) ? arg : nextStep(setup)) as GuideStep;
    const exit = (): void => {
      if (!setup.completedAt) {
        writeLater();
        setLater(true);
      }
      go('queue/mine');
    };
    return <SetupGuide status={setup} step={step} onStatus={loadSetup} onExit={exit} />;
  }
  const queueKey = section === 'queue' || !section ? arg ?? 'mine' : null;
  const queue = queueKey ? queueOf(queueKey) : null;
  const ticketId = section === 'tickets' && arg ? Number(arg) : null;
  const accountId = section === 'accounts' && arg ? Number(arg) : null;
  const adminPage = section === 'admin' && admin ? arg ?? 'sla' : null;

  const nav = (key: string, label: string, path: string, current: boolean, count?: number | null, tone?: string) => (
    <button key={key} type="button" className="nav-item" aria-current={current ? 'page' : undefined} onClick={() => go(path)}>
      <span className="nav-icon">{ICONS[key] ?? ICONS.all}</span>
      <span className="nav-label">{label}</span>
      {count !== undefined && count !== null ? <span className={`nav-count${tone && count > 0 ? ` ${tone}` : ''}`}>{count}</span> : null}
    </button>
  );

  let title: ReactNode = null;
  let body: ReactNode = null;
  let back: { label: string; path: string } | null = null;
  if (ticketId) {
    back = { label: 'Back to tickets', path: `queue/${queueKey ?? 'mine'}` };
    title = <span className="title-text">Ticket #{ticketId}</span>;
    body = <TicketDetail key={ticketId} id={ticketId} me={me} onChanged={refresh} />;
  } else if (accountId) {
    back = { label: 'Accounts', path: 'accounts' };
    title = <span className="title-text">Account</span>;
    body = <AccountDetail key={accountId} id={accountId} />;
  } else if (section === 'accounts') {
    title = 'Accounts';
    body = <Accounts />;
  } else if (section === 'credits' && lead) {
    title = 'Credits awaiting approval';
    body = <Credits onChanged={refresh} />;
  } else if (section === 'reports' && lead) {
    title = 'Reports';
    body = <Reports />;
  } else if (adminPage) {
    title = ADMIN_PAGES.find((p) => p.key === adminPage)?.label ?? 'Admin';
    body = adminPage === 'routing' ? <RoutingRules /> : adminPage === 'macros' ? <Macros /> : adminPage === 'team' ? <Team /> : adminPage === 'settings' ? <Settings setup={setup ?? null} /> : <SlaPolicies />;
  } else if (queue) {
    title = <>{queue.label}{tickets ? <span className="topbar-count">{tickets.filter((t) => inQueue(t, queue.key, me)).length}</span> : null}</>;
    body = ticketsError ? (
      <div className="content"><Notice kind="error">{ticketsError}</Notice></div>
    ) : tickets ? (
      <Queue queue={queue} tickets={tickets} me={me} search={search} creating={creating} onCloseCreate={() => setCreating(false)} onCreated={refresh} />
    ) : (
      <p className="loading content">Loading tickets…</p>
    );
  } else {
    body = <div className="content"><Notice kind="info">That page isn't available to your role. Pick a queue on the left.</Notice></div>;
  }

  return (
    <div className="shell">
      <nav className="sidebar" aria-label="Help desk">
        <div className="sidebar-brand">
          <span className="brand-mark" aria-hidden="true">Q</span>
          Help desk
        </div>
        <div className="sidebar-section">Tickets</div>
        {QUEUES.filter((q) => !q.adminOnly || admin).map((q) =>
          nav(q.key, q.label, `queue/${q.key}`, queueKey === q.key && !ticketId, tickets ? tickets.filter((t) => inQueue(t, q.key, me)).length : null, q.key === 'breached' ? 'count-danger' : q.key === 'at-risk' ? 'count-warning' : undefined),
        )}
        <div className="sidebar-section">Customers</div>
        {nav('accounts', 'Accounts', 'accounts', section === 'accounts')}
        {lead ? (
          <>
            <div className="sidebar-section">Team leads</div>
            {nav('credits', 'Credits to approve', 'credits', section === 'credits', pendingCredits, 'count-badge')}
            {nav('reports', 'Reports', 'reports', section === 'reports')}
          </>
        ) : null}
        {admin ? (
          <>
            <div className="sidebar-section">Admin</div>
            {ADMIN_PAGES.map((p) => nav(p.icon, p.label, `admin/${p.key}`, adminPage === p.key))}
          </>
        ) : null}
        <div className="sidebar-foot">
          <Avatar name={me.name} size="md" />
          <div className="sidebar-me">
            <strong>{me.name}</strong>
            <span>{roleLabel(me.role)}{me.team ? `, ${me.team.name}` : ''}</span>
          </div>
        </div>
      </nav>
      <div className="shell-main">
        <header className="topbar">
          {back ? <button type="button" className="back-button" onClick={() => (window.history.length > 1 ? window.history.back() : go(back!.path))}>← {back.label}</button> : null}
          <div className="topbar-title">{back ? <span className="crumb-sep" aria-hidden="true">/</span> : null}{title}</div>
          <div className="topbar-spacer" />
          {queue && !ticketId ? (
            <div className="search">
              <span className="search-icon"><SearchIcon /></span>
              <label htmlFor="search" className="visually-hidden">Search tickets</label>
              <input id="search" type="search" placeholder="Search subject, customer, account or number" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          ) : null}
          <button type="button" className="button" onClick={() => { if (!queue || ticketId) go('queue/mine'); setCreating(true); }}>New ticket</button>
        </header>
        {admin && setup && !setup.completedAt ? (
          <div className="setup-banner" role="status">
            <span><strong>Finish setting up your help desk.</strong> {(setup.steps ?? []).filter((s) => s.state !== 'TODO').length} of 4 steps done{setup.mailbox?.provider ? '' : '; the support email is not linked yet'}.</span>
            <button type="button" className="button small" onClick={() => go(`setup/${nextStep(setup)}`)}>Continue set-up</button>
          </div>
        ) : null}
        <main>{body}</main>
      </div>
    </div>
  );
}
