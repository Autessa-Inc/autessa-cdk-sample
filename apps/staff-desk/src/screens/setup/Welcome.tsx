// Shown to a company member who isn't on the desk yet. In a brand-new tenant, the stage's first admin starts the desk
// here and goes straight into the set-up guide; anyone else is told to ask an admin.
import { callTool, type SetupStatus } from '../../api';
import { useAction, useLoad } from '../../hooks';
import { Notice } from '../../ui';

export function Welcome({ message, onStarted }: { message: string; onStarted: () => Promise<void> }) {
  const status = useLoad(() => callTool<SetupStatus>('get_setup_status'), []);
  const action = useAction();
  const start = () => action.run('start', async () => {
    await callTool('set_up_help_desk');
    await onStarted();
    return '';
  });
  return (
    <div className="setup">
      <div className="setup-card">
        <span className="brand-mark" aria-hidden="true">Q</span>
        {status.data?.canSetUp ? (
          <>
            <h1>Welcome to your help desk</h1>
            <p>Setting it up takes a few minutes: your company's details, your team, your customer portal's address and the mailbox customers already write to. You can skip any step and come back to it later from Settings.</p>
            {action.result?.kind === 'error' ? <Notice kind="error">{action.result.text}</Notice> : null}
            <button type="button" className="button large" disabled={!!action.busy} onClick={() => void start()}>{action.busy ? 'Getting started…' : 'Set up the help desk'}</button>
          </>
        ) : status.data || status.error ? (
          <>
            <h1>You're not on the help desk yet</h1>
            <p>{message}</p>
            <p className="hint">An admin adds people on the Team screen. Once they have added you, reload this page.</p>
          </>
        ) : <p className="loading">Loading…</p>}
      </div>
    </div>
  );
}
