// Step 1: your company. Names, logo and brand color brand the customer portal and sign reply emails; the time zone and
// business hours are shown to customers in the portal (SLA timers still count calendar time; see the README).
import { useMemo, useState } from 'react';
import { callTool, type CompanyProfile } from '../../api';
import { useAction } from '../../hooks';
import { Notice } from '../../ui';
import { DAYS, StepFrame } from './parts';

const COMMON_ZONES = ['UTC', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'Europe/London', 'Europe/Berlin', 'Asia/Kolkata', 'Asia/Singapore', 'Australia/Sydney'];

function timeZones(current: string): string[] {
  let all: string[] = [];
  try {
    all = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.('timeZone') ?? [];
  } catch {
    all = [];
  }
  const list = all.length ? ['UTC', ...all.filter((z) => z !== 'UTC')] : COMMON_ZONES;
  return list.includes(current) ? list : [current, ...list];
}

export function CompanyStep({ profile, onSaved }: { profile: CompanyProfile; onSaved: () => Promise<void> }) {
  const [form, setForm] = useState<CompanyProfile>(profile);
  const zones = useMemo(() => timeZones(profile.timeZone), [profile.timeZone]);
  const action = useAction();
  const set = <K extends keyof CompanyProfile>(k: K, v: CompanyProfile[K]): void => setForm((f) => ({ ...f, [k]: v }));
  const toggleDay = (d: string): void => set('businessDays', form.businessDays.includes(d) ? form.businessDays.filter((x) => x !== d) : [...form.businessDays, d]);
  const validColor = /^#[0-9a-fA-F]{6}$/.test(form.brandColor);

  const save = () => action.run('save', async () => {
    await callTool('save_company_profile', { ...form, businessDays: form.businessDays.join(',') });
    await onSaved();
    return 'Saved.';
  });

  return (
    <StepFrame
      number={1}
      title="Your company"
      intro="How your support team appears to customers. You can change any of this later in Settings."
      next={{ label: action.busy ? 'Saving…' : 'Save and continue', onClick: () => void save(), disabled: !form.companyName.trim() || !form.supportTeamName.trim() || !form.businessDays.length }}
      busy={!!action.busy}
    >
      {action.result?.kind === 'error' ? <Notice kind="error">{action.result.text}</Notice> : null}
      <div className="step-columns">
        <div>
          <div className="form-grid two">
            <div className="field"><label htmlFor="c-name">Company name</label><input id="c-name" value={form.companyName} maxLength={80} onChange={(e) => set('companyName', e.target.value)} autoFocus /></div>
            <div className="field"><label htmlFor="c-team">Support team name</label><input id="c-team" value={form.supportTeamName} maxLength={80} onChange={(e) => set('supportTeamName', e.target.value)} /><p className="hint">Signs your reply emails.</p></div>
          </div>
          <div className="field">
            <label htmlFor="c-logo">Logo link <span className="optional">Optional</span></label>
            <input id="c-logo" type="url" placeholder="https://www.example.com/logo.png" value={form.logoUrl} onChange={(e) => set('logoUrl', e.target.value)} />
            <p className="hint">A web address that starts with https://. Shown in the portal's header.</p>
          </div>
          <div className="form-grid two">
            <div className="field">
              <label htmlFor="c-color">Brand color</label>
              <div className="color-field">
                <input type="color" aria-label="Pick a brand color" value={validColor ? form.brandColor : '#4f46e5'} onChange={(e) => set('brandColor', e.target.value)} />
                <input id="c-color" value={form.brandColor} maxLength={7} onChange={(e) => set('brandColor', e.target.value)} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="c-prefix">Ticket reference letters</label>
              <input id="c-prefix" value={form.ticketPrefix} maxLength={5} onChange={(e) => set('ticketPrefix', e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))} />
              <p className="hint">Email subjects show tickets as [{form.ticketPrefix || 'QF'}-1042].</p>
            </div>
          </div>
          <h2 className="section-title form-section">Business hours</h2>
          <div className="field">
            <label htmlFor="c-zone">Time zone</label>
            <select id="c-zone" value={form.timeZone} onChange={(e) => set('timeZone', e.target.value)}>
              {zones.map((z) => <option key={z} value={z}>{z.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
          <fieldset className="field days">
            <legend>Days you answer tickets</legend>
            <div className="day-chips">
              {DAYS.map(([key, label]) => (
                <label key={key} className={`day-chip${form.businessDays.includes(key) ? ' on' : ''}`}>
                  <input type="checkbox" checked={form.businessDays.includes(key)} onChange={() => toggleDay(key)} />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="form-grid two">
            <div className="field"><label htmlFor="c-start">Opening time</label><input id="c-start" type="time" value={form.businessHoursStart} onChange={(e) => set('businessHoursStart', e.target.value)} /></div>
            <div className="field"><label htmlFor="c-end">Closing time</label><input id="c-end" type="time" value={form.businessHoursEnd} onChange={(e) => set('businessHoursEnd', e.target.value)} /></div>
          </div>
          <p className="hint">Customers see these hours in the portal. SLA timers keep counting around the clock for now.</p>
        </div>
        <aside className="preview" aria-label="How customers see it">
          <div className="preview-label">How customers see it</div>
          <div className="preview-portal">
            <div className="preview-header">
              {form.logoUrl.startsWith('https://') ? <img src={form.logoUrl} alt="" className="preview-logo" /> : <span className="brand-mark" style={{ background: validColor ? form.brandColor : undefined }} aria-hidden="true">{(form.companyName || 'Q').charAt(0).toUpperCase()}</span>}
              <strong>{form.supportTeamName || 'Support'}</strong>
            </div>
            <div className="preview-hero">
              <span className="preview-title">How can we help?</span>
              <span className="preview-button" style={{ background: validColor ? form.brandColor : undefined }}>Open a ticket</span>
            </div>
          </div>
        </aside>
      </div>
    </StepFrame>
  );
}
