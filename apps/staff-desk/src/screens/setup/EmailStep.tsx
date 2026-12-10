// Step 4: the support email. A person connects the Gmail or Outlook account in Autessa (their own Google or Microsoft
// sign-in, in a new tab), then picks it here. From then on new emails become tickets every few minutes, and replies go
// out from that address.
import { useState } from 'react';
import { callTool, type MailAccount, type MailboxCheck, type MailboxStatus, type MailProvider } from '../../api';
import { go, useAction, useLoad } from '../../hooks';
import { formatDate, Notice, Panel, TimeAgo } from '../../ui';
import { providerName, StepFrame } from './parts';

/** Linking a mailbox: choose Gmail or Outlook, connect it in Autessa, then pick the account. */
export function ConnectMailbox({ links, current, onClose, onLinked }: { links: Record<MailProvider, string>; current: string | null; onClose?: () => void; onLinked: () => Promise<void> }) {
  const [provider, setProvider] = useState<MailProvider | null>(null);
  const [accounts, setAccounts] = useState<MailAccount[] | null>(null);
  const [chosen, setChosen] = useState('');
  const action = useAction();
  const load = (p: MailProvider) => action.run('load', async () => {
    const d = await callTool<{ accounts: MailAccount[] }>('list_mailbox_accounts', { provider: p });
    setAccounts(d.accounts);
    setChosen(d.accounts.find((a) => a.active)?.connectorId ?? '');
    return '';
  });
  const link = () => action.run('link', async () => {
    await callTool('link_support_mailbox', { provider, connectorId: chosen });
    await onLinked();
    return '';
  });
  const name = providerName(provider);

  const body = (
    <div className="stack">
      {action.result?.kind === 'error' ? <Notice kind="error">{action.result.text}</Notice> : null}
      <div>
        <h2 className="section-title">1. Which email service is your support address on?</h2>
        <div className="choice-cards" role="radiogroup" aria-label="Email service">
          {(['GMAIL', 'OUTLOOK'] as const).map((p) => (
            <button key={p} type="button" role="radio" aria-checked={provider === p} className={`choice-card${provider === p ? ' on' : ''}`} onClick={() => { setProvider(p); setAccounts(null); }}>
              <strong>{providerName(p)}</strong>
              <span>{p === 'GMAIL' ? 'Google Workspace or Gmail' : 'Microsoft 365 or Outlook.com'}</span>
            </button>
          ))}
        </div>
      </div>
      {provider ? (
        <div>
          <h2 className="section-title">2. Connect it in Autessa</h2>
          <p className="hint">Opens Autessa in a new tab. Sign in to the support mailbox there (not your personal one) and allow access. If a colleague connects it, ask them to share the connection with your company.</p>
          <div className="step-actions">
            <a className="button secondary" href={links[provider]} target="_blank" rel="noopener noreferrer">Connect {name} in Autessa ↗</a>
            <button type="button" className="button" disabled={!!action.busy} onClick={() => void load(provider)}>{action.busy === 'load' ? 'Looking…' : 'I\'ve connected it'}</button>
          </div>
        </div>
      ) : null}
      {provider && accounts ? (
        <div>
          <h2 className="section-title">3. Pick the support mailbox</h2>
          {accounts.length ? (
            <div className="account-list" role="radiogroup" aria-label="Mailbox">
              {accounts.map((a) => (
                <label key={a.connectorId} className={`account${chosen === a.connectorId ? ' on' : ''}${a.active ? '' : ' off'}`}>
                  <input type="radio" name="mailbox" disabled={!a.active} checked={chosen === a.connectorId} onChange={() => setChosen(a.connectorId)} />
                  <span>
                    <strong>{a.address ?? a.name}</strong>
                    <span className="cell-sub">{a.active ? a.name : 'This connection stopped working. Reconnect it in Autessa.'}{a.linked ? ' · in use now' : ''}</span>
                  </span>
                </label>
              ))}
            </div>
          ) : <Notice kind="info">No {name} accounts are connected that you can use yet. Connect one in Autessa, then choose I've connected it again.</Notice>}
          {accounts.length ? <div className="step-actions"><button type="button" className="button" disabled={!!action.busy || !chosen} onClick={() => void link()}>{action.busy === 'link' ? 'Linking…' : 'Use this mailbox'}</button></div> : null}
        </div>
      ) : null}
    </div>
  );
  if (!current) return body;
  return <Panel title="Use a different mailbox" onClose={onClose ?? (() => undefined)}>{body}</Panel>;
}

/** The linked mailbox: send a test, choose where handled emails go, check for new emails now, change or stop it. */
export function LinkedMailbox({ mailbox, onChanged, links }: { mailbox: MailboxStatus; links: Record<MailProvider, string>; onChanged: () => Promise<void> }) {
  const [changing, setChanging] = useState(false);
  const [confirmUnlink, setConfirmUnlink] = useState(false);
  const [checked, setChecked] = useState<MailboxCheck | null>(null);
  const folders = useLoad(() => callTool<{ kind: string; folders: Array<{ id: string; name: string }>; current: string | null }>('list_mailbox_folders'), [mailbox.address]);
  const [folder, setFolder] = useState<string | null>(null);
  const action = useAction();
  const kind = folders.data?.kind ?? (mailbox.provider === 'GMAIL' ? 'label' : 'folder');
  const folderValue = folder ?? folders.data?.current ?? '';

  const test = () => action.run('test', async () => {
    const d = await callTool<{ to: string }>('send_mailbox_test_email');
    await onChanged();
    return `Test email sent to ${d.to}. Check that inbox for it.`;
  });
  const saveFolder = () => action.run('folder', async () => {
    const d = await callTool<{ folderName: string | null }>('set_mailbox_folder', { folderId: folderValue || undefined });
    await onChanged();
    return d.folderName ? `Handled emails will be filed in "${d.folderName}".` : 'Handled emails will stay in the inbox, marked read.';
  });
  const checkNow = () => action.run('check', async () => {
    const d = await callTool<MailboxCheck>('check_support_mailbox');
    setChecked(d);
    await onChanged();
    if (d.problem) throw new Error(d.problem);
    return d.read ? '' : 'No new emails.';
  });
  const unlink = () => action.run('unlink', async () => {
    await callTool('unlink_support_mailbox');
    await onChanged();
    return '';
  });

  return (
    <div className="stack">
      <div className="domain-card">
        <div className="domain-head">
          <div>
            <div className="domain-name">{mailbox.address}</div>
            <div className="domain-headline">{providerName(mailbox.provider)} · new emails become tickets every few minutes, and replies go out from this address</div>
          </div>
          <span className="pill sla-on-track"><span className="pill-dot" aria-hidden="true" />Linked</span>
        </div>
        {mailbox.lastError ? <Notice kind="error">{mailbox.lastError}</Notice> : null}
        <dl className="facts">
          <div className="fact"><dt>Test email</dt><dd>{mailbox.testSentAt ? <>Sent {formatDate(mailbox.testSentAt)}</> : 'Not sent yet'}</dd></div>
          <div className="fact"><dt>Last checked for new emails</dt><dd>{mailbox.lastCheckedAt ? <TimeAgo iso={mailbox.lastCheckedAt} /> : 'Not yet'}</dd></div>
        </dl>
        {action.result?.text ? <Notice kind={action.result.kind}>{action.result.text}</Notice> : null}
        {checked && checked.read ? (
          <Notice kind="success">
            {checked.read} email{checked.read === 1 ? '' : 's'} read.{' '}
            {checked.created.length ? <>New ticket{checked.created.length === 1 ? '' : 's'}: {checked.created.map((id, i) => <span key={id}>{i ? ', ' : ''}<a href={`#/tickets/${id}`} onClick={(e) => { e.preventDefault(); go(`tickets/${id}`); }}>#{id}</a></span>)}. </> : null}
            {checked.added.length ? <>Replies added to {checked.added.map((id, i) => <span key={id}>{i ? ', ' : ''}<a href={`#/tickets/${id}`} onClick={(e) => { e.preventDefault(); go(`tickets/${id}`); }}>#{id}</a></span>)}. </> : null}
            {checked.skipped ? <>{checked.skipped} skipped (already added, or sent by your team).</> : null}
          </Notice>
        ) : null}
        <div className="step-actions">
          <button type="button" className="button" disabled={!!action.busy} onClick={() => void test()}>{action.busy === 'test' ? 'Sending…' : 'Send test email'}</button>
          <button type="button" className="button secondary" disabled={!!action.busy} onClick={() => void checkNow()}>{action.busy === 'check' ? 'Checking…' : 'Check for new emails now'}</button>
        </div>
        <div className="field folder-field">
          <label htmlFor="m-folder">After an email is added to a ticket, file it in</label>
          <div className="inline-field">
            <select id="m-folder" value={folderValue} onChange={(e) => setFolder(e.target.value)} disabled={!folders.data}>
              <option value="">Leave it in the inbox (marked read)</option>
              {(folders.data?.folders ?? []).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
            <button type="button" className="button secondary" disabled={!!action.busy || !folders.data || folderValue === (folders.data.current ?? '')} onClick={() => void saveFolder()}>Save</button>
          </div>
          {folders.error ? <p className="hint">{folders.error}</p> : <p className="hint">Create a {kind} such as "Help desk" in {providerName(mailbox.provider)} to see it here.</p>}
        </div>
        <div className="step-actions">
          <button type="button" className="button secondary" onClick={() => setChanging(true)}>Use a different mailbox</button>
          {confirmUnlink ? (
            <span className="confirm">
              <span>Stop using {mailbox.address}? Replies will come from Autessa's own address.</span>
              <button type="button" className="button danger small" disabled={!!action.busy} onClick={() => void unlink()}>Stop using it</button>
              <button type="button" className="button secondary small" onClick={() => setConfirmUnlink(false)}>Keep it</button>
            </span>
          ) : <button type="button" className="button secondary" onClick={() => setConfirmUnlink(true)}>Stop using this mailbox</button>}
        </div>
      </div>
      {changing ? <ConnectMailbox links={links} current={mailbox.address} onClose={() => setChanging(false)} onLinked={async () => { setChanging(false); await onChanged(); }} /> : null}
    </div>
  );
}

export function EmailStep({ mailbox, links, done, onBack, onNext, onSkip, onChanged }: { mailbox: MailboxStatus; links: Record<MailProvider, string>; done: boolean; onBack: () => void; onNext: () => void; onSkip: () => Promise<void>; onChanged: () => Promise<void> }) {
  const action = useAction();
  return (
    <StepFrame
      number={4}
      title="Support email"
      intro="Link the mailbox customers already write to, such as support@yourcompany.com. Each new email becomes a ticket, replies join their ticket, and your team's replies go out from that address. Internal notes are never emailed."
      onBack={onBack}
      onSkip={done ? undefined : () => void action.run('skip', async () => { await onSkip(); return ''; })}
      next={{ label: 'Continue', onClick: onNext }}
      busy={!!action.busy}
    >
      {action.result?.kind === 'error' ? <Notice kind="error">{action.result.text}</Notice> : null}
      {mailbox.provider && mailbox.address ? <LinkedMailbox mailbox={mailbox} links={links} onChanged={onChanged} /> : <ConnectMailbox links={links} current={null} onLinked={onChanged} />}
      {!mailbox.provider ? <p className="hint">Without a linked mailbox, replies are sent from Autessa's own address and customers reply in the portal.</p> : null}
    </StepFrame>
  );
}
