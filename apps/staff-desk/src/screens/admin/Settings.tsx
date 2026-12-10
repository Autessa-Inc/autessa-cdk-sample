// The desk's settings: the set-up guide (each step can be opened again from here), then every setting an admin can
// change: the company profile, wording customers see, the credit approval limit and when a ticket counts as at risk.
import { useState } from 'react';
import { callTool, type SetupStatus, type StepState } from '../../api';
import { go, useAction, useLoad } from '../../hooks';
import { formatDate, money, Notice, PageHeader, Panel, SortableTable, type Column } from '../../ui';
import { DAYS, daysText, providerName, StepStatePill } from '../setup/parts';

interface Setting { key: string; value: string; description: string; public: boolean; wholeNumber: boolean; kind: string; saved: boolean }

const NAMES: Record<string, string> = {
  company_name: 'Company name',
  support_team_name: 'Support team name',
  product_name: 'Product name',
  logo_url: 'Logo link',
  brand_color: 'Brand color',
  time_zone: 'Time zone',
  business_days: 'Business days',
  business_hours_start: 'Opening time',
  business_hours_end: 'Closing time',
  ticket_reference_prefix: 'Ticket reference letters',
  portal_welcome: 'Portal heading',
  csat_question: 'Rating question',
  csat_thanks: 'Rating thank-you',
  credit_approval_threshold_cents: 'Credit approval limit',
  sla_at_risk_percent: 'At-risk point',
};
const nameOf = (key: string): string => NAMES[key] ?? key;

function Shown({ s }: { s: Setting }) {
  if (s.key === 'credit_approval_threshold_cents') return <>{money(Number(s.value))} ({s.value} cents)</>;
  if (s.key === 'sla_at_risk_percent') return <>{s.value}% of the SLA time</>;
  if (s.kind === 'color') return <span className="swatch-value"><span className="swatch" style={{ background: s.value }} aria-hidden="true" />{s.value}</span>;
  if (s.kind === 'days') return <>{daysText(s.value.split(',').filter(Boolean))}</>;
  if (s.kind === 'url' && !s.value) return <span className="cell-sub">None</span>;
  if (s.kind === 'zone') return <>{s.value.replace(/_/g, ' ')}</>;
  return <>{s.value}</>;
}

function EditSetting({ setting, onClose, onSaved }: { setting: Setting; onClose: () => void; onSaved: (text: string) => Promise<void> }) {
  const [value, setValue] = useState(setting.value);
  const action = useAction();
  const save = () => action.run('save', async () => {
    await callTool('update_setting', { key: setting.key, value });
    await onSaved(`${nameOf(setting.key)} saved.`);
    return 'Saved.';
  });
  const days = value.split(',').filter(Boolean);
  let input;
  if (setting.kind === 'days') {
    input = (
      <div className="day-chips" id="setting-value">
        {DAYS.map(([key, label]) => (
          <label key={key} className={`day-chip${days.includes(key) ? ' on' : ''}`}>
            <input type="checkbox" checked={days.includes(key)} onChange={() => setValue((days.includes(key) ? days.filter((d) => d !== key) : [...days, key]).join(','))} />
            {label}
          </label>
        ))}
      </div>
    );
  } else if (setting.kind === 'time') {
    input = <input id="setting-value" type="time" value={value} onChange={(e) => setValue(e.target.value)} autoFocus />;
  } else if (setting.kind === 'color') {
    input = <div className="color-field"><input type="color" aria-label="Pick a color" value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : '#4f46e5'} onChange={(e) => setValue(e.target.value)} /><input id="setting-value" value={value} maxLength={7} onChange={(e) => setValue(e.target.value)} autoFocus /></div>;
  } else {
    input = <input id="setting-value" inputMode={setting.wholeNumber ? 'numeric' : undefined} value={value} onChange={(e) => setValue(setting.wholeNumber ? e.target.value.replace(/\D/g, '') : e.target.value)} autoFocus />;
  }
  return (
    <Panel title={`Edit ${nameOf(setting.key).toLowerCase()}`} onClose={onClose} footer={<><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button type="button" className="button" disabled={!!action.busy || !value.trim()} onClick={() => void save()}>Save</button></>}>
      {action.result?.kind === 'error' ? <Notice kind="error">{action.result.text}</Notice> : null}
      <div className="field">
        <label htmlFor="setting-value">{nameOf(setting.key)}</label>
        {input}
        <p className="hint">{setting.description}{setting.public ? ' Customers see this in the portal.' : ''}</p>
      </div>
    </Panel>
  );
}

type GuideRow = { id: number; key: string; label: string; state: StepState; summary: string };

/** The set-up guide's steps, each opened again with a click. */
function SetupSection({ setup }: { setup: SetupStatus }) {
  const summary: Record<string, string> = {
    company: setup.company ? `${setup.company.supportTeamName}, ${daysText(setup.company.businessDays)} ${setup.company.businessHoursStart} to ${setup.company.businessHoursEnd}` : '',
    team: setup.team ? `${setup.team.people} ${setup.team.people === 1 ? 'person' : 'people'} in ${setup.team.teams} ${setup.team.teams === 1 ? 'team' : 'teams'}` : '',
    portal: setup.portal?.domain ? `${setup.portal.domain} (${setup.portal.state === 'LIVE' ? 'verified' : setup.portal.state === 'FAILED' ? 'not verified' : 'waiting for DNS'})` : 'Autessa address only',
    email: setup.mailbox?.address ? `${setup.mailbox.address} (${providerName(setup.mailbox.provider)})` : 'Not linked',
  };
  const rows: GuideRow[] = (setup.steps ?? []).map((s, i) => ({ id: i + 1, key: s.key, label: s.label, state: s.state, summary: summary[s.key] ?? '' }));
  const cols: Column<GuideRow>[] = [
    { key: 'step', label: 'Step', render: (r) => <span className="ticket-subject">{r.label}</span>, sortValue: (r) => r.id },
    { key: 'state', label: 'State', render: (r) => <StepStatePill state={r.state} />, sortValue: (r) => r.state },
    { key: 'summary', label: 'Now', render: (r) => <span className="cell-sub wrap-cell">{r.summary}</span>, sortValue: (r) => r.summary },
  ];
  return (
    <section className="stack">
      <div className="section-head-row">
        <div>
          <h2 className="section-title">Set-up guide</h2>
          <p className="cell-sub">{setup.completedAt ? `Finished ${formatDate(setup.completedAt)}. Open a step to change it.` : 'Not finished yet. Open a step to carry on.'}</p>
        </div>
        <button type="button" className="button secondary" onClick={() => go('setup/review')}>Open the set-up guide</button>
      </div>
      <SortableTable rows={rows} columns={cols} initialSort={{ key: 'step', desc: false }} onOpen={(r) => go(`setup/${r.key}`)} empty="No steps." />
    </section>
  );
}

export function Settings({ setup }: { setup: SetupStatus | null }) {
  const list = useLoad(() => callTool<{ settings: Setting[] }>('list_settings').then((d) => d.settings.map((s, i) => ({ ...s, id: i + 1 }))), []);
  const [editing, setEditing] = useState<Setting | null>(null);
  const [saved, setSaved] = useState('');
  const columns: Column<Setting & { id: number }>[] = [
    { key: 'name', label: 'Setting', render: (s) => <span className="ticket-subject">{nameOf(s.key)}</span>, sortValue: (s) => nameOf(s.key) },
    { key: 'value', label: 'Value', render: (s) => <span className="wrap-cell"><Shown s={s} /></span>, sortValue: (s) => s.value },
    { key: 'description', label: 'What it does', render: (s) => <span className="cell-sub wrap-cell">{s.description}</span>, sortValue: (s) => s.description },
    { key: 'public', label: 'Seen by customers', render: (s) => (s.public ? 'Yes' : 'No'), sortValue: (s) => (s.public ? 0 : 1) },
  ];
  return (
    <div className="content stack">
      <PageHeader title="Settings" intro="Changes apply straight away, with no deploy. Every change is kept in the audit trail." />
      {setup ? <SetupSection setup={setup} /> : null}
      {saved ? <Notice kind="success">{saved}</Notice> : null}
      {list.error ? <Notice kind="error">{list.error}</Notice> : null}
      {editing ? <EditSetting key={editing.key} setting={editing} onClose={() => setEditing(null)} onSaved={async (t) => { setEditing(null); setSaved(t); await list.reload(); }} /> : null}
      <section className="stack">
        <h2 className="section-title">All settings</h2>
        {list.data ? <SortableTable rows={list.data} columns={columns} initialSort={{ key: 'name', desc: false }} onOpen={(s) => { setSaved(''); setEditing(s); }} empty="No settings." /> : null}
      </section>
    </div>
  );
}
