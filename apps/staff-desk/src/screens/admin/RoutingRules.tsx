// Which team gets each new ticket. Rules are checked from the lowest position; the first match wins.
import { useState } from 'react';
import { callTool, CATEGORIES, TIERS, type Team } from '../../api';
import { useAction, useLoad } from '../../hooks';
import { Notice, PageHeader, Panel, SortableTable, word, type Column } from '../../ui';

interface Rule { id: number; position: number; matchField: 'TIER' | 'CATEGORY' | 'ANY'; matchValue: string; team: { id: number; name: string } | null; active: boolean }

export const describeRule = (r: { matchField: string; matchValue: string }): string =>
  r.matchField === 'ANY' ? 'Any other ticket' : r.matchField === 'TIER' ? `Account tier is ${word(r.matchValue)}` : `Category is ${word(r.matchValue)}`;

/** The fields both the create and edit panels show. */
function RuleFields({ value, onChange, teams }: { value: { position: string; matchField: string; matchValue: string; teamId: string }; onChange: (v: typeof value) => void; teams: Team[] }) {
  const choices = value.matchField === 'TIER' ? TIERS : value.matchField === 'CATEGORY' ? CATEGORIES : [];
  return (
    <div className="form-grid four">
      <div className="field">
        <label htmlFor="rule-position">Position</label>
        <input id="rule-position" inputMode="numeric" value={value.position} onChange={(e) => onChange({ ...value, position: e.target.value.replace(/\D/g, '') })} />
        <p className="hint">Lower numbers are checked first.</p>
      </div>
      <div className="field">
        <label htmlFor="rule-field">Match on</label>
        <select id="rule-field" value={value.matchField} onChange={(e) => onChange({ ...value, matchField: e.target.value, matchValue: '' })}>
          <option value="TIER">Account tier</option>
          <option value="CATEGORY">Category</option>
          <option value="ANY">Any ticket</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="rule-value">Value</label>
        <select id="rule-value" value={value.matchValue} disabled={!choices.length} onChange={(e) => onChange({ ...value, matchValue: e.target.value })}>
          <option value="">{choices.length ? 'Choose…' : 'Not needed'}</option>
          {choices.map((c) => <option key={c} value={c}>{word(c)}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="rule-team">Send to team</label>
        <select id="rule-team" value={value.teamId} onChange={(e) => onChange({ ...value, teamId: e.target.value })}>
          <option value="">Choose…</option>
          {teams.filter((t) => t.active).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </div>
    </div>
  );
}

function CreateRoutingRule({ teams, onClose, onSaved }: { teams: Team[]; onClose: () => void; onSaved: (text: string) => Promise<void> }) {
  const [v, setV] = useState({ position: '50', matchField: 'TIER', matchValue: '', teamId: '' });
  const action = useAction();
  const save = () => action.run('save', async () => {
    await callTool('create_routing_rule', { position: v.position, matchField: v.matchField, matchValue: v.matchValue, teamId: v.teamId });
    await onSaved('Routing rule added. New tickets use it straight away.');
    return 'Saved.';
  });
  return (
    <Panel title="New routing rule" onClose={onClose} footer={<><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button type="button" className="button" disabled={!!action.busy || !v.teamId} onClick={() => void save()}>Add rule</button></>}>
      {action.result?.kind === 'error' ? <Notice kind="error">{action.result.text}</Notice> : null}
      <RuleFields value={v} onChange={setV} teams={teams} />
    </Panel>
  );
}

function EditRoutingRule({ rule, teams, onClose, onSaved }: { rule: Rule; teams: Team[]; onClose: () => void; onSaved: (text: string) => Promise<void> }) {
  const [v, setV] = useState({ position: String(rule.position), matchField: rule.matchField, matchValue: rule.matchValue, teamId: String(rule.team?.id ?? '') });
  const [active, setActive] = useState(rule.active);
  const action = useAction();
  const save = () => action.run('save', async () => {
    await callTool('update_routing_rule', { ruleId: rule.id, position: v.position, matchField: v.matchField, matchValue: v.matchValue, teamId: v.teamId, active });
    await onSaved('Routing rule saved.');
    return 'Saved.';
  });
  return (
    <Panel title="Edit routing rule" onClose={onClose} footer={<><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button type="button" className="button" disabled={!!action.busy || !v.teamId} onClick={() => void save()}>Save</button></>}>
      {action.result?.kind === 'error' ? <Notice kind="error">{action.result.text}</Notice> : null}
      <RuleFields value={v} onChange={(x) => setV({ ...x, matchField: x.matchField as Rule['matchField'] })} teams={teams} />
      <label className="check"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Rule is on</label>
    </Panel>
  );
}

export function RoutingRules() {
  const rules = useLoad(() => callTool<{ rules: Rule[] }>('list_routing_rules').then((d) => d.rules), []);
  const teams = useLoad(() => callTool<{ teams: Team[] }>('list_teams').then((d) => d.teams), []);
  const [panel, setPanel] = useState<'create' | Rule | null>(null);
  const [saved, setSaved] = useState('');
  const onSaved = async (text: string): Promise<void> => {
    setPanel(null);
    setSaved(text);
    await rules.reload();
  };
  const columns: Column<Rule>[] = [
    { key: 'position', label: 'Position', width: '90px', render: (r) => <span className="cell-id">{r.position}</span>, sortValue: (r) => r.position },
    { key: 'match', label: 'When', render: (r) => describeRule(r), sortValue: (r) => describeRule(r) },
    { key: 'team', label: 'Send to', render: (r) => r.team?.name ?? <span className="text-danger">Team missing</span>, sortValue: (r) => r.team?.name ?? '' },
    { key: 'active', label: 'State', render: (r) => <span className={`pill ${r.active ? 'sla-on-track' : 'muted-pill'}`}>{r.active ? 'On' : 'Off'}</span>, sortValue: (r) => (r.active ? 0 : 1) },
  ];
  return (
    <div className="content stack">
      <PageHeader
        title="Routing rules"
        intro="Each new ticket goes to the team of the first rule it matches, then to whoever on that team has waited longest for a ticket."
        actions={<button type="button" className="button" disabled={!teams.data} onClick={() => { setSaved(''); setPanel('create'); }}>New rule</button>}
      />
      {saved ? <Notice kind="success">{saved}</Notice> : null}
      {rules.error || teams.error ? <Notice kind="error">{rules.error || teams.error}</Notice> : null}
      {panel === 'create' && teams.data ? <CreateRoutingRule teams={teams.data} onClose={() => setPanel(null)} onSaved={onSaved} /> : null}
      {panel && panel !== 'create' && teams.data ? <EditRoutingRule key={panel.id} rule={panel} teams={teams.data} onClose={() => setPanel(null)} onSaved={onSaved} /> : null}
      {rules.data ? <SortableTable rows={rules.data} columns={columns} initialSort={{ key: 'position', desc: false }} onOpen={(r) => { setSaved(''); setPanel(r); }} empty="No routing rules yet. Without one, new tickets wait for an admin." /> : null}
    </div>
  );
}
