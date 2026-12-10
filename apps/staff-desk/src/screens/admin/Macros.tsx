// Saved replies. Everyone on the desk can insert them in the reply box; only admins add or change them.
import { useState } from 'react';
import { callTool, type Macro } from '../../api';
import { useAction, useLoad } from '../../hooks';
import { Notice, PageHeader, Panel, SortableTable, type Column } from '../../ui';

function Variables({ list }: { list: string[] }) {
  return (
    <p className="hint">
      You can use: {list.map((v, i) => <span key={v}><code>{v}</code>{i < list.length - 1 ? ' ' : ''}</span>)}
    </p>
  );
}

function CreateMacro({ variables, onClose, onSaved }: { variables: string[]; onClose: () => void; onSaved: (text: string) => Promise<void> }) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('Hi {{customer.first_name}},\n\n\n\n{{agent.first_name}}');
  const action = useAction();
  const save = () => action.run('save', async () => {
    await callTool('create_macro', { title, body });
    await onSaved(`Saved reply "${title}" added.`);
    return 'Saved.';
  });
  return (
    <Panel title="New saved reply" onClose={onClose} footer={<><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button type="button" className="button" disabled={!!action.busy || !title.trim() || !body.trim()} onClick={() => void save()}>Add saved reply</button></>}>
      {action.result?.kind === 'error' ? <Notice kind="error">{action.result.text}</Notice> : null}
      <div className="field"><label htmlFor="m-title">Title</label><input id="m-title" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} autoFocus /></div>
      <div className="field"><label htmlFor="m-body">Reply</label><textarea id="m-body" value={body} onChange={(e) => setBody(e.target.value)} /><Variables list={variables} /></div>
    </Panel>
  );
}

function EditMacro({ macro, variables, onClose, onSaved }: { macro: Macro; variables: string[]; onClose: () => void; onSaved: (text: string) => Promise<void> }) {
  const [title, setTitle] = useState(macro.title);
  const [body, setBody] = useState(macro.body);
  const [active, setActive] = useState(macro.active);
  const action = useAction();
  const save = () => action.run('save', async () => {
    await callTool('update_macro', { macroId: macro.id, title, body, active });
    await onSaved(`Saved reply "${title}" updated.`);
    return 'Saved.';
  });
  return (
    <Panel title={`Edit "${macro.title}"`} onClose={onClose} footer={<><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button type="button" className="button" disabled={!!action.busy || !title.trim() || !body.trim()} onClick={() => void save()}>Save</button></>}>
      {action.result?.kind === 'error' ? <Notice kind="error">{action.result.text}</Notice> : null}
      <div className="field"><label htmlFor="m-title">Title</label><input id="m-title" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} /></div>
      <div className="field"><label htmlFor="m-body">Reply</label><textarea id="m-body" value={body} onChange={(e) => setBody(e.target.value)} /><Variables list={variables} /></div>
      <label className="check"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Show in the reply box</label>
    </Panel>
  );
}

export function Macros() {
  const list = useLoad(() => callTool<{ macros: Macro[]; variables: string[] }>('list_macros'), []);
  const [panel, setPanel] = useState<'create' | Macro | null>(null);
  const [saved, setSaved] = useState('');
  const onSaved = async (text: string): Promise<void> => {
    setPanel(null);
    setSaved(text);
    await list.reload();
  };
  const variables = list.data?.variables ?? [];
  const columns: Column<Macro>[] = [
    { key: 'title', label: 'Title', render: (m) => <span className="ticket-subject">{m.title}</span>, sortValue: (m) => m.title },
    { key: 'body', label: 'Reply', render: (m) => <span className="cell-sub preview">{m.body.replace(/\s+/g, ' ')}</span>, sortValue: (m) => m.body },
    { key: 'active', label: 'State', render: (m) => <span className={`pill ${m.active ? 'sla-on-track' : 'muted-pill'}`}>{m.active ? 'On' : 'Off'}</span>, sortValue: (m) => (m.active ? 0 : 1) },
  ];
  return (
    <div className="content stack">
      <PageHeader title="Saved replies" intro="Replies your team can insert with one click. Variables such as {{customer.first_name}} are filled in for each ticket." actions={<button type="button" className="button" onClick={() => { setSaved(''); setPanel('create'); }}>New saved reply</button>} />
      {saved ? <Notice kind="success">{saved}</Notice> : null}
      {list.error ? <Notice kind="error">{list.error}</Notice> : null}
      {panel === 'create' ? <CreateMacro variables={variables} onClose={() => setPanel(null)} onSaved={onSaved} /> : null}
      {panel && panel !== 'create' ? <EditMacro key={panel.id} macro={panel} variables={variables} onClose={() => setPanel(null)} onSaved={onSaved} /> : null}
      {list.data ? <SortableTable rows={list.data.macros} columns={columns} initialSort={{ key: 'title', desc: false }} onOpen={(m) => { setSaved(''); setPanel(m); }} empty="No saved replies yet." /> : null}
    </div>
  );
}
