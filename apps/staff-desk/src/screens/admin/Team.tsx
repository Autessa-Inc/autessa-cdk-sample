// Teams and the people on the desk. A person's role decides what they can do: agents work their team's tickets, team
// leads also reassign and approve credits, admins change the desk's setup.
import { useState } from 'react';
import { callTool, type StaffPerson, type Team as TeamT } from '../../api';
import { useAction, useLoad } from '../../hooks';
import { Avatar, Notice, PageHeader, Panel, roleLabel, SortableTable, type Column } from '../../ui';

const ROLES = ['AGENT', 'LEAD', 'ADMIN'] as const;
type Row = StaffPerson & { teamName: string };

function RoleSelect({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
      {ROLES.map((r) => <option key={r} value={r}>{roleLabel(r)}</option>)}
    </select>
  );
}

function TeamSelect({ id, value, onChange, teams }: { id: string; value: string; onChange: (v: string) => void; teams: TeamT[] }) {
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">No team</option>
      {teams.filter((t) => t.active).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
    </select>
  );
}

export function CreateTeam({ onClose, onSaved }: { onClose: () => void; onSaved: (text: string) => Promise<void> }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const action = useAction();
  const save = () => action.run('save', async () => {
    await callTool('create_team', { name, description });
    await onSaved(`Team ${name} added. Add a routing rule to send it tickets.`);
    return 'Saved.';
  });
  return (
    <Panel title="New team" onClose={onClose} footer={<><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button type="button" className="button" disabled={!!action.busy || !name.trim()} onClick={() => void save()}>Add team</button></>}>
      {action.result?.kind === 'error' ? <Notice kind="error">{action.result.text}</Notice> : null}
      <div className="form-grid">
        <div className="field"><label htmlFor="t-name">Name</label><input id="t-name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} autoFocus /></div>
        <div className="field"><label htmlFor="t-desc">What it handles</label><input id="t-desc" value={description} maxLength={200} onChange={(e) => setDescription(e.target.value)} /></div>
      </div>
    </Panel>
  );
}

function EditTeam({ team, onClose, onSaved }: { team: TeamT; onClose: () => void; onSaved: (text: string) => Promise<void> }) {
  const [name, setName] = useState(team.name);
  const [description, setDescription] = useState(team.description);
  const [active, setActive] = useState(team.active);
  const action = useAction();
  const save = () => action.run('save', async () => {
    await callTool('update_team', { teamId: team.id, name, description, active });
    await onSaved(`Team ${name} saved.`);
    return 'Saved.';
  });
  return (
    <Panel title={`Edit team ${team.name}`} onClose={onClose} footer={<><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button type="button" className="button" disabled={!!action.busy || !name.trim()} onClick={() => void save()}>Save</button></>}>
      {action.result?.kind === 'error' ? <Notice kind="error">{action.result.text}</Notice> : null}
      <div className="form-grid">
        <div className="field"><label htmlFor="t-name">Name</label><input id="t-name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} /></div>
        <div className="field"><label htmlFor="t-desc">What it handles</label><input id="t-desc" value={description} maxLength={200} onChange={(e) => setDescription(e.target.value)} /></div>
      </div>
      <label className="check"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Team is active</label>
    </Panel>
  );
}

export function AddStaffMember({ teams, onClose, onSaved }: { teams: TeamT[]; onClose: () => void; onSaved: (text: string) => Promise<void> }) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('AGENT');
  const [teamId, setTeamId] = useState('');
  const action = useAction();
  const save = () => action.run('save', async () => {
    await callTool('add_staff_member', { email, name, role, teamId });
    await onSaved(`${name} is on the desk as ${roleLabel(role)}. They sign in with their own Autessa account.`);
    return 'Saved.';
  });
  return (
    <Panel title="Add someone to the desk" onClose={onClose} footer={<><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button type="button" className="button" disabled={!!action.busy || !email.trim() || !name.trim()} onClick={() => void save()}>Add person</button></>}>
      {action.result?.kind === 'error' ? <Notice kind="error">{action.result.text}</Notice> : null}
      <div className="form-grid four">
        <div className="field"><label htmlFor="s-email">Autessa sign-in email</label><input id="s-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus /></div>
        <div className="field"><label htmlFor="s-name">Name</label><input id="s-name" value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div className="field"><label htmlFor="s-role">Role</label><RoleSelect id="s-role" value={role} onChange={setRole} /></div>
        <div className="field"><label htmlFor="s-team">Team</label><TeamSelect id="s-team" value={teamId} onChange={setTeamId} teams={teams} /></div>
      </div>
    </Panel>
  );
}

function EditStaffMember({ person, teams, onClose, onSaved }: { person: StaffPerson; teams: TeamT[]; onClose: () => void; onSaved: (text: string) => Promise<void> }) {
  const [name, setName] = useState(person.name);
  const [role, setRole] = useState<string>(person.role);
  const [teamId, setTeamId] = useState(String(person.teamId ?? ''));
  const [active, setActive] = useState(person.active);
  const action = useAction();
  const save = () => action.run('save', async () => {
    await callTool('update_staff_member', { staffId: person.id, name, role, teamId, active });
    await onSaved(`${name} saved.`);
    return 'Saved.';
  });
  return (
    <Panel title={`Edit ${person.name}`} onClose={onClose} footer={<><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button type="button" className="button" disabled={!!action.busy || !name.trim()} onClick={() => void save()}>Save</button></>}>
      {action.result?.kind === 'error' ? <Notice kind="error">{action.result.text}</Notice> : null}
      <p className="hint panel-intro">{person.email}</p>
      <div className="form-grid">
        <div className="field"><label htmlFor="s-name">Name</label><input id="s-name" value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div className="field"><label htmlFor="s-role">Role</label><RoleSelect id="s-role" value={role} onChange={setRole} /></div>
        <div className="field"><label htmlFor="s-team">Team</label><TeamSelect id="s-team" value={teamId} onChange={setTeamId} teams={teams} /></div>
      </div>
      <label className="check"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> On the desk (can sign in and work tickets)</label>
    </Panel>
  );
}

type PanelState = { kind: 'create-team' } | { kind: 'edit-team'; team: TeamT } | { kind: 'add-person' } | { kind: 'edit-person'; person: StaffPerson } | null;

export function Team() {
  const list = useLoad(() => callTool<{ teams: TeamT[]; withoutTeam: StaffPerson[] }>('list_teams'), []);
  const [panel, setPanel] = useState<PanelState>(null);
  const [saved, setSaved] = useState('');
  const onSaved = async (text: string): Promise<void> => {
    setPanel(null);
    setSaved(text);
    await list.reload();
  };
  const teams = list.data?.teams ?? [];
  const people: Row[] = [
    ...teams.flatMap((t) => t.members.map((m) => ({ ...m, teamName: t.name }))),
    ...(list.data?.withoutTeam ?? []).map((m) => ({ ...m, teamName: '' })),
  ];
  const teamRows = teams.map((t) => ({ ...t, count: t.members.filter((m) => m.active).length }));

  const peopleCols: Column<Row>[] = [
    { key: 'name', label: 'Name', render: (p) => <span className="person"><Avatar name={p.name} /><span className="person-name">{p.name}</span></span>, sortValue: (p) => p.name },
    { key: 'email', label: 'Email', render: (p) => <span className="cell-sub">{p.email}</span>, sortValue: (p) => p.email },
    { key: 'role', label: 'Role', render: (p) => roleLabel(p.role), sortValue: (p) => ROLES.indexOf(p.role) },
    { key: 'team', label: 'Team', render: (p) => p.teamName || <span className="cell-sub">No team</span>, sortValue: (p) => p.teamName || '~' },
    { key: 'active', label: 'State', render: (p) => <span className={`pill ${p.active ? 'sla-on-track' : 'muted-pill'}`}>{p.active ? 'Active' : 'Off the desk'}</span>, sortValue: (p) => (p.active ? 0 : 1) },
  ];
  const teamCols: Column<(typeof teamRows)[number]>[] = [
    { key: 'name', label: 'Team', render: (t) => <span className="ticket-subject">{t.name}</span>, sortValue: (t) => t.name },
    { key: 'description', label: 'Handles', render: (t) => <span className="cell-sub">{t.description}</span>, sortValue: (t) => t.description },
    { key: 'count', label: 'People', render: (t) => t.count, sortValue: (t) => t.count },
    { key: 'active', label: 'State', render: (t) => <span className={`pill ${t.active ? 'sla-on-track' : 'muted-pill'}`}>{t.active ? 'Active' : 'Off'}</span>, sortValue: (t) => (t.active ? 0 : 1) },
  ];

  return (
    <div className="content stack">
      <PageHeader
        title="Team"
        intro="Agents work their team's tickets. Team leads also reassign tickets and approve credits. Admins change the desk's setup."
        actions={<>
          <button type="button" className="button secondary" onClick={() => { setSaved(''); setPanel({ kind: 'create-team' }); }}>New team</button>
          <button type="button" className="button" disabled={!list.data} onClick={() => { setSaved(''); setPanel({ kind: 'add-person' }); }}>Add person</button>
        </>}
      />
      {saved ? <Notice kind="success">{saved}</Notice> : null}
      {list.error ? <Notice kind="error">{list.error}</Notice> : null}
      {panel?.kind === 'create-team' ? <CreateTeam onClose={() => setPanel(null)} onSaved={onSaved} /> : null}
      {panel?.kind === 'edit-team' ? <EditTeam key={panel.team.id} team={panel.team} onClose={() => setPanel(null)} onSaved={onSaved} /> : null}
      {panel?.kind === 'add-person' ? <AddStaffMember teams={teams} onClose={() => setPanel(null)} onSaved={onSaved} /> : null}
      {panel?.kind === 'edit-person' ? <EditStaffMember key={panel.person.id} person={panel.person} teams={teams} onClose={() => setPanel(null)} onSaved={onSaved} /> : null}
      {list.data ? (
        <>
          <section className="stack">
            <h2 className="section-title">People</h2>
            <SortableTable rows={people} columns={peopleCols} initialSort={{ key: 'name', desc: false }} onOpen={(p) => { setSaved(''); setPanel({ kind: 'edit-person', person: p }); }} empty="Nobody is on the desk yet." />
          </section>
          <section className="stack">
            <h2 className="section-title">Teams</h2>
            <SortableTable rows={teamRows} columns={teamCols} initialSort={{ key: 'name', desc: false }} onOpen={(t) => { setSaved(''); setPanel({ kind: 'edit-team', team: t }); }} empty="No teams yet." />
          </section>
        </>
      ) : null}
    </div>
  );
}
