// The set-up guide: five short steps with a progress list on the left. Each step is its own screen at #/setup/<step>,
// so the browser's back button works and an admin can come back to any step from Settings. Where the guide stands is
// stored in Settings by the tools, so it resumes where it was left.
import { useCallback } from 'react';
import { callTool, type SetupStatus, type StepKey } from '../../api';
import { go } from '../../hooks';
import { CompanyStep } from './CompanyStep';
import { EmailStep } from './EmailStep';
import { PortalStep } from './PortalStep';
import { ReviewStep } from './ReviewStep';
import { TeamStep } from './TeamStep';

export type GuideStep = StepKey | 'review';
export const GUIDE_STEPS: Array<{ key: GuideStep; label: string }> = [
  { key: 'company', label: 'Your company' },
  { key: 'team', label: 'Team' },
  { key: 'portal', label: 'Portal address' },
  { key: 'email', label: 'Support email' },
  { key: 'review', label: 'Review and finish' },
];

/** The first step not done or skipped, else the review. */
export function nextStep(status: SetupStatus): GuideStep {
  return status.steps?.find((s) => s.state === 'TODO')?.key ?? 'review';
}

export function SetupGuide({ status, step, onStatus, onExit }: { status: SetupStatus; step: GuideStep; onStatus: () => Promise<void>; onExit: () => void }) {
  const states = Object.fromEntries((status.steps ?? []).map((s) => [s.key, s.state])) as Record<StepKey, 'DONE' | 'SKIPPED' | 'TODO'>;
  const index = Math.max(0, GUIDE_STEPS.findIndex((s) => s.key === step));
  const doneCount = (status.steps ?? []).filter((s) => s.state !== 'TODO').length;
  const open = useCallback((k: GuideStep) => go(`setup/${k}`), []);
  const after = (k: GuideStep): void => open(GUIDE_STEPS[GUIDE_STEPS.findIndex((s) => s.key === k) + 1]?.key ?? 'review');
  const before = (k: GuideStep): void => open(GUIDE_STEPS[Math.max(0, GUIDE_STEPS.findIndex((s) => s.key === k) - 1)]!.key);
  const mark = async (k: StepKey, state: 'DONE' | 'SKIPPED'): Promise<void> => {
    await callTool('set_setup_step', { step: k, state });
    await onStatus();
    after(k);
  };

  let body;
  if (step === 'company') body = <CompanyStep profile={status.company!} onSaved={async () => { await onStatus(); after('company'); }} />;
  else if (step === 'team') body = <TeamStep onBack={() => before('team')} onDone={() => mark('team', 'DONE')} onSkip={() => mark('team', 'SKIPPED')} />;
  else if (step === 'portal') body = <PortalStep done={states.portal === 'DONE'} onBack={() => before('portal')} onNext={() => after('portal')} onSkip={() => mark('portal', 'SKIPPED')} onChanged={onStatus} />;
  else if (step === 'email') body = <EmailStep mailbox={status.mailbox!} links={status.links!} done={states.email === 'DONE'} onBack={() => before('email')} onNext={() => after('email')} onSkip={() => mark('email', 'SKIPPED')} onChanged={onStatus} />;
  else body = <ReviewStep status={status} onOpen={open} onBack={() => before('review')} onFinish={async () => { if (!status.completedAt) await callTool('finish_setup'); await onStatus(); onExit(); }} />;

  return (
    <div className="onboard">
      <header className="onboard-top">
        <div className="sidebar-brand onboard-brand">
          <span className="brand-mark" aria-hidden="true">{(status.company?.companyName || 'Q').charAt(0).toUpperCase()}</span>
          Set up your help desk
        </div>
        <button type="button" className="button secondary" onClick={onExit}>{status.completedAt ? 'Back to the desk' : 'Finish later'}</button>
      </header>
      <div className="onboard-body">
        <nav className="onboard-steps" aria-label="Set-up steps">
          <div className="onboard-progress">
            <div className="onboard-progress-text">{doneCount} of 4 steps done</div>
            <div className="bar" aria-hidden="true"><span className="bar-fill" style={{ width: `${(doneCount / 4) * 100}%` }} /></div>
          </div>
          <ol>
            {GUIDE_STEPS.map((s, i) => {
              const state = s.key === 'review' ? (status.completedAt ? 'DONE' : 'TODO') : states[s.key];
              return (
                <li key={s.key}>
                  <button type="button" className={`onboard-step${i === index ? ' current' : ''}`} aria-current={i === index ? 'step' : undefined} onClick={() => open(s.key)}>
                    <span className={`step-dot ${state === 'DONE' ? 'done' : state === 'SKIPPED' ? 'skipped' : ''}`} aria-hidden="true">{state === 'DONE' ? '✓' : state === 'SKIPPED' ? '–' : i + 1}</span>
                    <span className="onboard-step-text">
                      <span>{s.label}</span>
                      <span className="onboard-step-state">{state === 'DONE' ? 'Done' : state === 'SKIPPED' ? 'Skipped' : i === index ? 'In progress' : 'To do'}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
        <main className="onboard-main">{body}</main>
      </div>
    </div>
  );
}
