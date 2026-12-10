// SLA targets by account tier and priority. New tickets and priority changes use them; open tickets keep theirs.
import { useState } from 'react';
import { callTool } from '../../api';
import { useAction, useLoad } from '../../hooks';
import { formatMinutes, Notice, PageHeader, Panel, PRIORITY_ORDER, PriorityBadge, SortableTable, TierBadge, type Column } from '../../ui';

interface Policy { id: number; tier: string; priority: string; firstResponseMinutes: number; resolutionMinutes: number }

const TIER_ORDER = ['ENTERPRISE', 'BUSINESS', 'STANDARD'];

function EditPolicy({ policy, onClose, onSaved }: { policy: Policy; onClose: () => void; onSaved: (text: string) => Promise<void> }) {
  const [first, setFirst] = useState(String(policy.firstResponseMinutes));
  const [resolution, setResolution] = useState(String(policy.resolutionMinutes));
  const action = useAction();
  const save = () => action.run('save', async () => {
    await callTool('update_sla_policy', { policyId: policy.id, firstResponseMinutes: first, resolutionMinutes: resolution });
    await onSaved('SLA policy saved. New tickets and priority changes use it from now on.');
    return 'Saved.';
  });
  return (
    <Panel
      title={`Edit SLA: ${policy.tier.charAt(0) + policy.tier.slice(1).toLowerCase()} accounts, ${policy.priority.toLowerCase()} priority`}
      onClose={onClose}
      footer={<>
        <button type="button" className="button secondary" onClick={onClose}>Cancel</button>
        <button type="button" className="button" disabled={!!action.busy} onClick={() => void save()}>Save</button>
      </>}
    >
      {action.result?.kind === 'error' ? <Notice kind="error">{action.result.text}</Notice> : null}
      <div className="form-grid">
        <div className="field">
          <label htmlFor="sla-first">First reply within (minutes)</label>
          <input id="sla-first" inputMode="numeric" value={first} onChange={(e) => setFirst(e.target.value.replace(/\D/g, ''))} />
          <p className="hint">{first ? formatMinutes(Number(first)) : ''}</p>
        </div>
        <div className="field">
          <label htmlFor="sla-res">Solve within (minutes)</label>
          <input id="sla-res" inputMode="numeric" value={resolution} onChange={(e) => setResolution(e.target.value.replace(/\D/g, ''))} />
          <p className="hint">{resolution ? formatMinutes(Number(resolution)) : ''}</p>
        </div>
      </div>
    </Panel>
  );
}

export function SlaPolicies() {
  const list = useLoad(() => callTool<{ policies: Policy[] }>('list_sla_policies').then((d) => d.policies), []);
  const [editing, setEditing] = useState<Policy | null>(null);
  const [saved, setSaved] = useState('');
  const columns: Column<Policy>[] = [
    { key: 'tier', label: 'Account tier', render: (p) => <TierBadge tier={p.tier} />, sortValue: (p) => `${TIER_ORDER.indexOf(p.tier)}-${PRIORITY_ORDER.indexOf(p.priority)}` },
    { key: 'priority', label: 'Priority', render: (p) => <PriorityBadge priority={p.priority} />, sortValue: (p) => PRIORITY_ORDER.indexOf(p.priority) },
    { key: 'first', label: 'First reply within', render: (p) => formatMinutes(p.firstResponseMinutes), sortValue: (p) => p.firstResponseMinutes },
    { key: 'resolution', label: 'Solve within', render: (p) => formatMinutes(p.resolutionMinutes), sortValue: (p) => p.resolutionMinutes },
  ];
  return (
    <div className="content stack">
      <PageHeader title="SLA policies" intro="How fast each account tier gets a first reply and a solution, by priority. Click a row to change it." />
      {saved ? <Notice kind="success">{saved}</Notice> : null}
      {list.error ? <Notice kind="error">{list.error}</Notice> : null}
      {editing ? <EditPolicy key={editing.id} policy={editing} onClose={() => setEditing(null)} onSaved={async (t) => { setEditing(null); setSaved(t); await list.reload(); }} /> : null}
      {list.data ? <SortableTable rows={list.data} columns={columns} initialSort={{ key: 'tier', desc: false }} onOpen={(p) => { setSaved(''); setEditing(p); }} empty="No SLA policies yet. Run the first-time setup to add the defaults." /> : null}
    </div>
  );
}
