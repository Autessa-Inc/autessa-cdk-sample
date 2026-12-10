// Step 2: the team. Adds people with their role and team, using the Team screen's own forms and tools, so the guide and
// the Team screen can't disagree.
import { useState } from 'react';
import { callTool, type StaffPerson, type Team } from '../../api';
import { useAction, useLoad } from '../../hooks';
import { Avatar, Notice, roleLabel, SortableTable, type Column } from '../../ui';
import { AddStaffMember, CreateTeam } from '../admin/Team';
import { StepFrame } from './parts';

type Row = StaffPerson & { teamName: string };

export function TeamStep({ onBack, onDone, onSkip }: { onBack: () => void; onDone: () => Promise<void>; onSkip: () => Promise<void> }) {
  const list = useLoad(() => callTool<{ teams: Team[]; withoutTeam: StaffPerson[] }>('list_teams'), []);
  const [panel, setPanel] = useState<'person' | 'team' | null>(null);
  const [saved, setSaved] = useState('');
  const action = useAction();
  const teams = list.data?.teams ?? [];
  const people: Row[] = [
    ...teams.flatMap((t) => t.members.map((m) => ({ ...m, teamName: t.name }))),
    ...(list.data?.withoutTeam ?? []).map((m) => ({ ...m, teamName: '' })),
  ].filter((p) => p.active);
  const onSaved = async (text: string): Promise<void> => {
    setPanel(null);
    setSaved(text);
    await list.reload();
  };
  const cols: Column<Row>[] = [
    { key: 'name', label: 'Name', render: (p) => <span className="person"><Avatar name={p.name} /><span className="person-name">{p.name}</span></span>, sortValue: (p) => p.name },
    { key: 'email', label: 'Autessa sign-in email', render: (p) => <span className="cell-sub">{p.email}</span>, sortValue: (p) => p.email },
    { key: 'role', label: 'Role', render: (p) => roleLabel(p.role), sortValue: (p) => p.role },
    { key: 'team', label: 'Team', render: (p) => p.teamName || <span className="cell-sub">No team</span>, sortValue: (p) => p.teamName || '~' },
  ];
  const finish = (fn: () => Promise<void>) => action.run('next', async () => { await fn(); return ''; });

  return (
    <StepFrame
      number={2}
      title="Your team"
      intro="Add the people who answer tickets. Agents work their team's tickets, team leads also reassign and approve credits, and admins change the desk's set-up. Each person signs in with their own Autessa account."
      onBack={onBack}
      onSkip={() => void finish(onSkip)}
      next={{ label: 'Continue', onClick: () => void finish(onDone) }}
      busy={!!action.busy}
    >
      {action.result?.kind === 'error' ? <Notice kind="error">{action.result.text}</Notice> : null}
      {saved ? <Notice kind="success">{saved}</Notice> : null}
      {list.error ? <Notice kind="error">{list.error}</Notice> : null}
      <div className="step-actions">
        <button type="button" className="button" disabled={!list.data} onClick={() => { setSaved(''); setPanel('person'); }}>Add person</button>
        <button type="button" className="button secondary" onClick={() => { setSaved(''); setPanel('team'); }}>New team</button>
        <span className="cell-sub">{people.length} {people.length === 1 ? 'person' : 'people'} in {teams.filter((t) => t.active).length} {teams.length === 1 ? 'team' : 'teams'}</span>
      </div>
      {panel === 'person' ? <AddStaffMember teams={teams} onClose={() => setPanel(null)} onSaved={onSaved} /> : null}
      {panel === 'team' ? <CreateTeam onClose={() => setPanel(null)} onSaved={onSaved} /> : null}
      {list.data ? <SortableTable rows={people} columns={cols} initialSort={{ key: 'name', desc: false }} empty="Nobody is on the desk yet." /> : <p className="loading">Loading your team…</p>}
    </StepFrame>
  );
}
