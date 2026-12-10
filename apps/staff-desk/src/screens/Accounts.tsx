// Every customer account with its tier and how its tickets are doing.
import { callTool } from '../api';
import { go, useLoad } from '../hooks';
import { Notice, PageHeader, SortableTable, TierBadge, type Column } from '../ui';

interface AccountRow { id: number; name: string; tier: string; domain: string; people: number; openTickets: number; breachedTickets: number }

const TIER_ORDER = ['ENTERPRISE', 'BUSINESS', 'STANDARD'];
const COLUMNS: Column<AccountRow>[] = [
  { key: 'name', label: 'Account', render: (a) => <span className="ticket-subject">{a.name}</span>, sortValue: (a) => a.name },
  { key: 'tier', label: 'Tier', render: (a) => <TierBadge tier={a.tier} />, sortValue: (a) => TIER_ORDER.indexOf(a.tier) },
  { key: 'domain', label: 'Domain', render: (a) => <span className="cell-sub">{a.domain}</span>, sortValue: (a) => a.domain },
  { key: 'people', label: 'People', render: (a) => a.people, sortValue: (a) => a.people },
  { key: 'open', label: 'Open tickets', render: (a) => a.openTickets, sortValue: (a) => a.openTickets },
  { key: 'breached', label: 'Breached', render: (a) => <span className={a.breachedTickets ? 'text-danger strong' : 'cell-sub'}>{a.breachedTickets}</span>, sortValue: (a) => a.breachedTickets },
];

export function Accounts() {
  const { data, error } = useLoad(() => callTool<{ accounts: AccountRow[] }>('list_accounts').then((d) => d.accounts), []);
  return (
    <div className="content stack">
      <PageHeader title="Accounts" intro="The companies you support. Each account's tier sets its SLA targets." />
      {error ? <Notice kind="error">{error}</Notice> : null}
      {data ? <SortableTable rows={data} columns={COLUMNS} initialSort={{ key: 'breached', desc: true }} onOpen={(a) => go(`accounts/${a.id}`)} empty="There are no accounts yet." /> : !error ? <p className="loading">Loading accounts…</p> : null}
    </div>
  );
}
