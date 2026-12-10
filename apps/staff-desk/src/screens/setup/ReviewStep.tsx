// Step 5: review and finish. Everything set so far, with a link to change each part.
import type { SetupStatus, StepKey } from '../../api';
import { useAction } from '../../hooks';
import { formatDate, Notice } from '../../ui';
import { daysText, providerName, StepFrame, StepStatePill } from './parts';

function Row({ title, state, children, onChange }: { title: string; state: 'DONE' | 'SKIPPED' | 'TODO'; children: React.ReactNode; onChange: () => void }) {
  return (
    <div className="review-row">
      <div className="review-title"><strong>{title}</strong><StepStatePill state={state} /></div>
      <div className="review-body">{children}</div>
      <button type="button" className="button secondary small" onClick={onChange}>Change</button>
    </div>
  );
}

export function ReviewStep({ status, onOpen, onBack, onFinish }: { status: SetupStatus; onOpen: (step: StepKey) => void; onBack: () => void; onFinish: () => Promise<void> }) {
  const action = useAction();
  const state = (k: StepKey) => status.steps?.find((s) => s.key === k)?.state ?? 'TODO';
  const c = status.company!;
  const m = status.mailbox!;
  const p = status.portal!;
  const finished = !!status.completedAt;
  return (
    <StepFrame
      number={5}
      title={finished ? 'Your help desk is set up' : 'Review and finish'}
      intro={finished ? `Set-up was finished on ${formatDate(status.completedAt)}. Change anything below, or go back to the desk.` : 'Check everything below. You can change any of it later from Settings.'}
      onBack={onBack}
      next={{ label: finished ? 'Go to the desk' : action.busy ? 'Finishing…' : 'Finish set-up', onClick: () => void action.run('finish', async () => { await onFinish(); return ''; }), disabled: state('company') !== 'DONE' }}
      busy={!!action.busy}
    >
      {action.result?.kind === 'error' ? <Notice kind="error">{action.result.text}</Notice> : null}
      {state('company') !== 'DONE' ? <Notice kind="info">Save your company profile (step 1) to finish.</Notice> : null}
      <div className="review">
        <Row title="Your company" state={state('company')} onChange={() => onOpen('company')}>
          <span className="swatch" style={{ background: c.brandColor }} aria-hidden="true" />
          {c.supportTeamName} at {c.companyName}. Open {daysText(c.businessDays)}, {c.businessHoursStart} to {c.businessHoursEnd} ({c.timeZone.replace(/_/g, ' ')}). Tickets show as [{c.ticketPrefix}-1042] in emails.
        </Row>
        <Row title="Team" state={state('team')} onChange={() => onOpen('team')}>
          {status.team!.people} {status.team!.people === 1 ? 'person' : 'people'} in {status.team!.teams} {status.team!.teams === 1 ? 'team' : 'teams'}.
        </Row>
        <Row title="Customer portal address" state={state('portal')} onChange={() => onOpen('portal')}>
          {p.domain ? <>{p.domain}: {p.state === 'LIVE' ? 'verified and live' : p.state === 'FAILED' ? 'couldn\'t be verified yet' : 'waiting for DNS records'}.</> : 'Only its Autessa address for now.'}
        </Row>
        <Row title="Support email" state={state('email')} onChange={() => onOpen('email')}>
          {m.address ? <>{m.address} ({providerName(m.provider)}). {m.testSentAt ? 'Test email sent.' : 'No test email sent yet.'}</> : 'Not linked. Replies are sent from Autessa\'s own address.'}
        </Row>
      </div>
    </StepFrame>
  );
}
