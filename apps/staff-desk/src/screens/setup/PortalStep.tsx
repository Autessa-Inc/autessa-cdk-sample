// Step 3: the customer portal's address. The portal already works at its Autessa address; this gives it one on your own
// domain. Add the address, create the DNS records shown, then Check until it is verified.
import { useState } from 'react';
import { callTool, type PortalDomain } from '../../api';
import { useAction, useLoad } from '../../hooks';
import { Notice, Panel } from '../../ui';
import { CopyButton, DomainStatePill, StepFrame } from './parts';

/** Adding an address, or replacing the current one. */
function AddDomain({ current, onClose, onAdded }: { current: string | null; onClose?: () => void; onAdded: (d: PortalDomain) => void }) {
  const [domain, setDomain] = useState('');
  const action = useAction();
  const add = () => action.run('add', async () => {
    const d = await callTool<PortalDomain>('add_portal_domain', { domain, replace: current ? true : undefined });
    onAdded(d);
    return '';
  });
  const form = (
    <>
      {action.result?.kind === 'error' ? <Notice kind="error">{action.result.text}</Notice> : null}
      <div className="field">
        <label htmlFor="d-name">{current ? 'New address' : 'Your portal\'s address'}</label>
        <div className="inline-field">
          <input id="d-name" placeholder="support.yourcompany.com" value={domain} onChange={(e) => setDomain(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && domain.trim()) void add(); }} autoFocus={!!current} />
          {!current ? <button type="button" className="button" disabled={!!action.busy || !domain.trim()} onClick={() => void add()}>{action.busy ? 'Adding…' : 'Add address'}</button> : null}
        </div>
        <p className="hint">Use a subdomain you own, such as support.yourcompany.com. Next you'll see the DNS records to create.</p>
      </div>
    </>
  );
  if (!current) return form;
  return (
    <Panel title={`Replace ${current}`} onClose={onClose ?? (() => undefined)} footer={<><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button type="button" className="button" disabled={!!action.busy || !domain.trim()} onClick={() => void add()}>{action.busy ? 'Replacing…' : 'Replace address'}</button></>}>
      <p className="hint panel-intro">{current} stops serving the portal straight away. The portal stays at its Autessa address until the new one is verified.</p>
      {form}
    </Panel>
  );
}

/** The added address: its state in plain words, the DNS records with copy buttons, and Check / Replace / Remove. */
function DomainStatus({ domain, onChanged, onRemoved }: { domain: PortalDomain; onChanged: (d: PortalDomain) => void; onRemoved: () => void }) {
  const [replacing, setReplacing] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const action = useAction();
  const check = () => action.run('check', async () => {
    const d = await callTool<PortalDomain>('check_portal_domain');
    onChanged(d);
    return d.state === 'LIVE' ? 'Verified. Your portal is live at its new address.' : d.state === 'FAILED' ? '' : 'Checked. ' + d.headline + '.';
  });
  const remove = () => action.run('remove', async () => {
    await callTool('remove_portal_domain');
    onRemoved();
    return '';
  });
  return (
    <div className="stack">
      <div className="domain-card">
        <div className="domain-head">
          <div>
            <div className="domain-name">{domain.domain}</div>
            <div className="domain-headline">{domain.headline}</div>
          </div>
          <DomainStatePill state={domain.state} />
        </div>
        <p className="domain-next">{domain.next}</p>
        {domain.detail ? <p className="hint">What Autessa saw: {domain.detail}</p> : null}
        {domain.liveUrl ? <p><a href={domain.liveUrl} target="_blank" rel="noopener noreferrer">Open {domain.liveUrl}</a></p> : null}
        {domain.state !== 'LIVE' && domain.records.length ? (
          <>
            <div className="table-wrap">
              <table className="data-table dns-table">
                <thead><tr><th>Type</th><th>Name</th><th>Value</th><th>Why</th></tr></thead>
                <tbody>
                  {domain.records.map((r) => (
                    <tr key={r.type + r.name}>
                      <td data-label="Type"><strong>{r.type}</strong></td>
                      <td data-label="Name"><span className="dns-value"><code>{r.name}</code><CopyButton value={r.name} label={`${r.type} name`} /></span></td>
                      <td data-label="Value"><span className="dns-value"><code>{r.value}</code><CopyButton value={r.value} label={`${r.type} value`} /></span></td>
                      <td data-label="Why" className="cell-sub">{r.purpose}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="hint">Create these at the company that hosts your domain's DNS. Some providers add your domain to the name for you; if yours does, enter only the part before it (for example, <code>support</code>).</p>
          </>
        ) : null}
        {action.result ? (action.result.text ? <Notice kind={action.result.kind}>{action.result.text}</Notice> : null) : null}
        <div className="step-actions">
          {domain.state !== 'LIVE' ? <button type="button" className="button" disabled={!!action.busy} onClick={() => void check()}>{action.busy === 'check' ? 'Checking…' : 'Check'}</button> : null}
          <button type="button" className="button secondary" disabled={!!action.busy} onClick={() => setReplacing(true)}>Replace address</button>
          {confirmRemove ? (
            <span className="confirm">
              <span>Stop using {domain.domain}?</span>
              <button type="button" className="button danger small" disabled={!!action.busy} onClick={() => void remove()}>Remove</button>
              <button type="button" className="button secondary small" onClick={() => setConfirmRemove(false)}>Keep it</button>
            </span>
          ) : <button type="button" className="button secondary" disabled={!!action.busy} onClick={() => setConfirmRemove(true)}>Remove</button>}
        </div>
      </div>
      {replacing ? <AddDomain current={domain.domain} onClose={() => setReplacing(false)} onAdded={(d) => { setReplacing(false); onChanged(d); }} /> : null}
    </div>
  );
}

export function PortalStep({ done, onBack, onNext, onSkip, onChanged }: { done: boolean; onBack: () => void; onNext: () => void; onSkip: () => Promise<void>; onChanged: () => Promise<void> }) {
  const address = useLoad(() => callTool<{ autessaUrl: string | null; domain: PortalDomain | null }>('get_portal_address'), []);
  const [domain, setDomain] = useState<PortalDomain | null | undefined>(undefined);
  const shown = domain === undefined ? address.data?.domain ?? null : domain;
  const update = (d: PortalDomain | null): void => {
    setDomain(d);
    void onChanged();
  };
  const action = useAction();
  return (
    <StepFrame
      number={3}
      title="Customer portal address"
      intro="Your customers open tickets and follow replies in the portal. It already works at its Autessa address; give it an address on your own domain so customers recognize it."
      onBack={onBack}
      onSkip={done ? undefined : () => void action.run('skip', async () => { await onSkip(); return ''; })}
      next={{ label: 'Continue', onClick: onNext }}
      busy={!!action.busy}
    >
      {address.error ? <Notice kind="error">{address.error}</Notice> : null}
      {action.result?.kind === 'error' ? <Notice kind="error">{action.result.text}</Notice> : null}
      <div className="fact-row">
        <span className="cell-sub">Autessa address</span>
        {address.data?.autessaUrl ? (
          <span className="dns-value"><a href={address.data.autessaUrl} target="_blank" rel="noopener noreferrer">{address.data.autessaUrl}</a><CopyButton value={address.data.autessaUrl} label="portal address" /></span>
        ) : <span className="cell-sub">{address.data ? 'Shown here once the portal is published.' : 'Loading…'}</span>}
      </div>
      {address.data ? (shown ? <DomainStatus domain={shown} onChanged={update} onRemoved={() => update(null)} /> : <AddDomain current={null} onAdded={update} />) : null}
    </StepFrame>
  );
}
