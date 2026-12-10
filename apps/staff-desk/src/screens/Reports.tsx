// How the desk is doing. Every number is a count or a percentage of tickets; nothing here is money.
import { useState } from 'react';
import { callTool } from '../api';
import { useLoad } from '../hooks';
import { Bar, Notice, PageHeader, SortableTable, StatTile, word, type Column } from '../ui';

interface Volume { total: number; byStatus: Record<string, number>; byPriority: Record<string, number>; byTeam: Record<string, number> }
interface Attainment { solved: number; met: number; percent: number | null; byTeam: Record<string, { solved: number; met: number; percent: number | null }> }
interface BacklogRow { open: number; onTrack: number; atRisk: number; breached: number; unassigned: number }
interface Backlog { total: BacklogRow; byTeam: Record<string, BacklogRow> }
interface Csat { average: number | null; responses: number; byScore: Record<string, number>; byTeam: Record<string, { average: number | null; responses: number }> }

const PERIODS = [7, 30, 90];

/** A small table of name -> count, with a bar for each, sortable by either column. */
function CountTable({ title, counts, label }: { title: string; counts: Record<string, number>; label: (k: string) => string }) {
  const rows = Object.entries(counts).map(([k, v], i) => ({ id: i + 1, name: label(k), count: v }));
  const max = Math.max(1, ...rows.map((r) => r.count));
  const columns: Column<{ id: number; name: string; count: number }>[] = [
    { key: 'name', label: title, render: (r) => r.name, sortValue: (r) => r.id },
    { key: 'count', label: 'Tickets', render: (r) => <span className="bar-cell"><Bar value={r.count} max={max} /><span className="num">{r.count}</span></span>, sortValue: (r) => r.count, width: '55%' },
  ];
  return <SortableTable rows={rows} columns={columns} initialSort={{ key: 'name', desc: false }} empty="No tickets in this period." />;
}

export function Reports() {
  const [days, setDays] = useState(30);
  const volume = useLoad(() => callTool<Volume>('report_volume', { days }), [days]);
  const sla = useLoad(() => callTool<Attainment>('report_sla_attainment', { days }), [days]);
  const backlog = useLoad(() => callTool<Backlog>('report_backlog'), []);
  const csat = useLoad(() => callTool<Csat>('report_csat', { days }), [days]);
  const error = volume.error || sla.error || backlog.error || csat.error;

  const backlogRows = backlog.data ? Object.entries(backlog.data.byTeam).map(([name, r], i) => ({ id: i + 1, name, ...r })) : [];
  const backlogCols: Column<(typeof backlogRows)[number]>[] = [
    { key: 'name', label: 'Team', render: (r) => r.name, sortValue: (r) => r.name },
    { key: 'open', label: 'Unsolved', render: (r) => r.open, sortValue: (r) => r.open },
    { key: 'onTrack', label: 'On track', render: (r) => r.onTrack, sortValue: (r) => r.onTrack },
    { key: 'atRisk', label: 'At risk', render: (r) => <span className={r.atRisk ? 'text-warning strong' : ''}>{r.atRisk}</span>, sortValue: (r) => r.atRisk },
    { key: 'breached', label: 'Breached', render: (r) => <span className={r.breached ? 'text-danger strong' : ''}>{r.breached}</span>, sortValue: (r) => r.breached },
    { key: 'unassigned', label: 'Unassigned', render: (r) => r.unassigned, sortValue: (r) => r.unassigned },
  ];

  const slaRows = sla.data ? Object.entries(sla.data.byTeam).map(([name, r], i) => ({ id: i + 1, name, ...r })) : [];
  const slaCols: Column<(typeof slaRows)[number]>[] = [
    { key: 'name', label: 'Team', render: (r) => r.name, sortValue: (r) => r.name },
    { key: 'solved', label: 'Solved', render: (r) => r.solved, sortValue: (r) => r.solved },
    { key: 'met', label: 'Met SLA', render: (r) => r.met, sortValue: (r) => r.met },
    { key: 'percent', label: 'Attainment', render: (r) => (r.percent === null ? <span className="cell-sub">No solved tickets</span> : <span className="bar-cell"><Bar value={r.percent} max={100} tone={r.percent < 80 ? 'danger' : 'success'} /><span className="num">{r.percent}%</span></span>), sortValue: (r) => r.percent ?? -1, width: '40%' },
  ];

  const csatRows = csat.data ? Object.entries(csat.data.byTeam).map(([name, r], i) => ({ id: i + 1, name, ...r })) : [];
  const csatCols: Column<(typeof csatRows)[number]>[] = [
    { key: 'name', label: 'Team', render: (r) => r.name, sortValue: (r) => r.name },
    { key: 'average', label: 'Average rating', render: (r) => (r.average === null ? '' : `${r.average.toFixed(1)} / 5`), sortValue: (r) => r.average ?? 0 },
    { key: 'responses', label: 'Ratings', render: (r) => r.responses, sortValue: (r) => r.responses },
  ];

  return (
    <div className="content stack">
      <PageHeader
        title="Reports"
        intro="Ticket counts and SLA results. The backlog is right now; everything else covers the period you pick."
        actions={
          <div className="segmented" role="radiogroup" aria-label="Period">
            {PERIODS.map((p) => <button key={p} type="button" role="radio" aria-checked={days === p} className={days === p ? 'on' : ''} onClick={() => setDays(p)}>Last {p} days</button>)}
          </div>
        }
      />
      {error ? <Notice kind="error">{error}</Notice> : null}
      <div className="stats">
        <StatTile label="Tickets opened" value={volume.data?.total ?? '…'} sub={`In the last ${days} days`} />
        <StatTile label="SLA attainment" value={sla.data ? (sla.data.percent === null ? 'No data' : `${sla.data.percent}%`) : '…'} sub={sla.data ? `${sla.data.met} of ${sla.data.solved} solved tickets met both targets` : ''} tone={sla.data?.percent != null && sla.data.percent < 80 ? 'danger' : 'success'} />
        <StatTile label="Unsolved now" value={backlog.data?.total.open ?? '…'} sub={backlog.data ? `${backlog.data.total.breached} breached, ${backlog.data.total.atRisk} at risk` : ''} tone={backlog.data?.total.breached ? 'danger' : undefined} />
        <StatTile label="Customer rating" value={csat.data ? (csat.data.average === null ? 'No ratings' : `${csat.data.average.toFixed(1)} / 5`) : '…'} sub={csat.data ? `${csat.data.responses} rating${csat.data.responses === 1 ? '' : 's'}` : ''} />
      </div>

      <section className="stack">
        <h2 className="section-title">Backlog by team, now</h2>
        <SortableTable rows={backlogRows} columns={backlogCols} initialSort={{ key: 'breached', desc: true }} empty="No unsolved tickets." />
      </section>

      <section className="stack">
        <h2 className="section-title">SLA attainment by team</h2>
        <SortableTable rows={slaRows} columns={slaCols} initialSort={{ key: 'name', desc: false }} empty="No tickets were solved in this period." />
      </section>

      {volume.data ? (
        <div className="three-col">
          <section className="stack"><h2 className="section-title">Opened, by status</h2><CountTable title="Status" counts={volume.data.byStatus} label={(k) => (k === 'WAITING' ? 'Waiting on customer' : word(k))} /></section>
          <section className="stack"><h2 className="section-title">Opened, by priority</h2><CountTable title="Priority" counts={volume.data.byPriority} label={word} /></section>
          <section className="stack"><h2 className="section-title">Opened, by team</h2><CountTable title="Team" counts={volume.data.byTeam} label={(k) => k} /></section>
        </div>
      ) : null}

      {csat.data ? (
        <div className="two-col">
          <section className="stack"><h2 className="section-title">Ratings, 1 to 5</h2><CountTable title="Rating" counts={csat.data.byScore} label={(k) => `${k} star${k === '1' ? '' : 's'}`} /></section>
          <section className="stack"><h2 className="section-title">Ratings by team</h2><SortableTable rows={csatRows} columns={csatCols} initialSort={{ key: 'average', desc: true }} empty="No ratings in this period." /></section>
        </div>
      ) : null}
    </div>
  );
}
