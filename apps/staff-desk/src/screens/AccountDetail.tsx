// One account: how its SLAs are going, its people, its tickets and its credits.
import { callTool, type Credit, type Ticket } from '../api';
import { go, useLoad } from '../hooks';
import { formatDate, money, Notice, SortableTable, StatTile, TierBadge, word, type Column } from '../ui';
import { TicketTable } from './TicketTable';

interface AccountDetailData {
  account: { id: number; name: string; tier: string; domain: string; creditBalanceCents: number };
  people: Array<{ id: number; name: string; email: string }>;
  tickets: Ticket[];
  hiddenTickets: number;
  sla: { periodDays: number; solved: number; met: number; percent: number | null; openBreached: number };
  credits: Credit[];
}

const PEOPLE: Column<{ id: number; name: string; email: string }>[] = [
  { key: 'name', label: 'Name', render: (p) => p.name, sortValue: (p) => p.name },
  { key: 'email', label: 'Email', render: (p) => <span className="cell-sub">{p.email}</span>, sortValue: (p) => p.email },
];

const CREDIT_COLUMNS: Column<Credit>[] = [
  { key: 'requestedAt', label: 'Requested', render: (c) => <span className="cell-sub">{formatDate(c.requestedAt)}</span>, sortValue: (c) => c.requestedAt ?? '' },
  { key: 'amount', label: 'Amount', render: (c) => money(c.amountCents), sortValue: (c) => c.amountCents },
  { key: 'status', label: 'Status', render: (c) => <span className={`pill credit-${c.status.toLowerCase()}`}>{c.status === 'PENDING' ? 'Waiting for approval' : word(c.status)}</span>, sortValue: (c) => c.status },
  { key: 'reason', label: 'Reason', render: (c) => <span className="wrap-cell">{c.reason}</span>, sortValue: (c) => c.reason },
  { key: 'requestedBy', label: 'Requested by', render: (c) => <span className="cell-sub">{c.requestedBy}</span>, sortValue: (c) => c.requestedBy },
  { key: 'decidedBy', label: 'Decided by', render: (c) => <span className="cell-sub">{c.decidedBy ?? ''}</span>, sortValue: (c) => c.decidedBy ?? '' },
];

export function AccountDetail({ id }: { id: number }) {
  const { data, error } = useLoad(() => callTool<AccountDetailData>('get_account', { accountId: id }), [id]);
  if (error) return <div className="content"><Notice kind="error">{error}</Notice></div>;
  if (!data) return <p className="loading content">Loading account…</p>;
  const { account, sla } = data;
  return (
    <div className="content stack">
      <div className="page-head">
        <div>
          <h1>{account.name} <TierBadge tier={account.tier} /></h1>
          <p className="page-intro">{account.domain}</p>
        </div>
      </div>
      <div className="stats">
        <StatTile label="SLA attainment" value={sla.percent === null ? 'No data' : `${sla.percent}%`} sub={`${sla.met} of ${sla.solved} solved tickets met their targets in the last ${sla.periodDays} days`} tone={sla.percent !== null && sla.percent < 80 ? 'danger' : 'success'} />
        <StatTile label="Open and breached" value={sla.openBreached} sub="Unsolved tickets past an SLA target" tone={sla.openBreached ? 'danger' : undefined} />
        <StatTile label="Open tickets" value={data.tickets.filter((t) => t.status !== 'SOLVED').length} sub={data.hiddenTickets ? `${data.hiddenTickets} more belong to other teams` : 'Tickets you can work'} />
        <StatTile label="Credit balance" value={money(account.creditBalanceCents)} sub="Credits applied to the account" />
      </div>
      <section className="stack">
        <h2 className="section-title">Tickets</h2>
        <TicketTable tickets={data.tickets} empty={data.hiddenTickets ? 'This account\'s tickets belong to other teams.' : 'This account has no tickets.'} onOpen={(t) => go(`tickets/${t.id}`)} initialSort={{ key: 'openedAt', desc: true }} />
      </section>
      <div className="two-col">
        <section className="stack">
          <h2 className="section-title">People</h2>
          <SortableTable rows={data.people} columns={PEOPLE} initialSort={{ key: 'name', desc: false }} empty="No one from this account has signed up yet." />
        </section>
        <section className="stack">
          <h2 className="section-title">Credits</h2>
          <SortableTable rows={data.credits} columns={CREDIT_COLUMNS} initialSort={{ key: 'requestedAt', desc: true }} empty="No credits for this account." />
        </section>
      </div>
    </div>
  );
}
