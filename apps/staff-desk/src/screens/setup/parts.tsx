// Small pieces the set-up guide's steps share: the step's frame with its buttons, a copy button and state pills.
import { useState, type ReactNode } from 'react';
import type { DomainState, StepState } from '../../api';

/** One step: a heading, a line of explanation, the step's content, and Back / Skip / Continue at the bottom. */
export function StepFrame({ number, title, intro, children, onBack, onSkip, next, busy }: {
  number: number;
  title: string;
  intro: ReactNode;
  children: ReactNode;
  onBack?: () => void;
  onSkip?: () => void;
  next?: { label: string; onClick: () => void; disabled?: boolean };
  busy?: boolean;
}) {
  return (
    <section className="step" aria-labelledby="step-title">
      <div className="step-head">
        <span className="step-kicker">Step {number} of 5</span>
        <h1 id="step-title">{title}</h1>
        <p className="page-intro">{intro}</p>
      </div>
      <div className="step-body">{children}</div>
      <div className="step-foot">
        {onBack ? <button type="button" className="button secondary" onClick={onBack} disabled={busy}>Back</button> : <span />}
        <div className="step-foot-right">
          {onSkip ? <button type="button" className="button secondary" onClick={onSkip} disabled={busy}>Skip for now</button> : null}
          {next ? <button type="button" className="button" onClick={next.onClick} disabled={busy || next.disabled}>{next.label}</button> : null}
        </div>
      </div>
    </section>
  );
}

/** Copies a value and says so for a moment. */
export function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const t = document.createElement('textarea');
      t.value = value;
      document.body.appendChild(t);
      t.select();
      document.execCommand('copy');
      t.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button type="button" className="button secondary small copy-button" aria-label={`Copy ${label}`} onClick={() => void copy()}>
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

const STEP_STATE: Record<StepState, { label: string; cls: string }> = {
  DONE: { label: 'Done', cls: 'sla-on-track' },
  SKIPPED: { label: 'Skipped', cls: 'muted-pill' },
  TODO: { label: 'To do', cls: 'sla-at-risk' },
};
export function StepStatePill({ state }: { state: StepState }) {
  const s = STEP_STATE[state];
  return <span className={`pill ${s.cls}`}><span className="pill-dot" aria-hidden="true" />{s.label}</span>;
}

const DOMAIN_STATE: Record<DomainState, { label: string; cls: string }> = {
  WAITING: { label: 'Waiting for DNS', cls: 'sla-at-risk' },
  SETTING_UP: { label: 'Setting up', cls: 'status-open' },
  LIVE: { label: 'Verified', cls: 'sla-on-track' },
  FAILED: { label: 'Failed', cls: 'sla-breached' },
  OFF: { label: 'Off', cls: 'muted-pill' },
};
export function DomainStatePill({ state }: { state: DomainState }) {
  const s = DOMAIN_STATE[state];
  return <span className={`pill ${s.cls}`}><span className="pill-dot" aria-hidden="true" />{s.label}</span>;
}

/** A label and a value in a summary list. */
export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="fact">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export const DAYS: Array<[string, string]> = [['MON', 'Mon'], ['TUE', 'Tue'], ['WED', 'Wed'], ['THU', 'Thu'], ['FRI', 'Fri'], ['SAT', 'Sat'], ['SUN', 'Sun']];

/** ["MON".."FRI"] -> "Mon to Fri"; other sets are listed. */
export function daysText(days: string[]): string {
  const keys = DAYS.map((d) => d[0]);
  const idx = days.map((d) => keys.indexOf(d)).filter((i) => i >= 0).sort((a, b) => a - b);
  if (!idx.length) return 'No days';
  const run = idx.every((v, i) => i === 0 || v === idx[i - 1]! + 1);
  if (run && idx.length > 2) return `${DAYS[idx[0]!]![1]} to ${DAYS[idx[idx.length - 1]!]![1]}`;
  return idx.map((i) => DAYS[i]![1]).join(', ');
}

export const providerName = (p: string | null | undefined): string => (p === 'GMAIL' ? 'Gmail' : p === 'OUTLOOK' ? 'Outlook' : '');
