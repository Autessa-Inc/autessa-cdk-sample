/**
 * How a business tool is declared. Each tool is one business action, in its own file under tools/<domain>/, and its
 * declaration (in infra/domains/<domain>.ts) says:
 * - who may call it (`roles`),
 * - its typed inputs (`args`) and what it returns (`returns`),
 * - exactly which tables it touches and how (`reads`, `inserts`, `updates`), and which shared libraries it uses.
 *
 * From that one declaration we build the tool: a short header (TOOL and TABLES), the shared libraries from lib/, then
 * the tool's own file, shaken so the tool carries only the library code it can reach (`shakeScript`). TABLES holds only the table operations the tool declared, each a small native table tool, so a
 * tool can't reach a table it didn't ask for, and the declaration is the one place to review what it can do.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Tool, shakeScript, type Project, type ShakePart } from '@autessa/cdk';
import { APPEND_ONLY, COLUMNS, type TableName } from './schema';

/** `member` is any signed-in company member who isn't on the desk yet; only the first-run setup tool accepts it. */
export const ROLES = ['customer', 'agent', 'lead', 'admin', 'automation', 'member'] as const;
export type HelpdeskRole = (typeof ROLES)[number];

export type ArgType = 'string' | 'integer' | 'boolean';
export interface ArgSpec {
  type: ArgType;
  description: string;
  required?: boolean;
}

/** Shared AutessaScript in lib/. Every tool gets core, dates, db and who; the rest are opt-in. */
export type Lib = 'settings' | 'audit' | 'tickets' | 'sla' | 'routing' | 'redact' | 'macros' | 'reports' | 'setup' | 'portal' | 'mail';
const BASE_LIBS = ['core', 'dates', 'db', 'who'];
/** Libraries that need other libraries, joined in this order. */
const LIB_NEEDS: Partial<Record<Lib, Lib[]>> = { sla: ['settings'], tickets: ['sla', 'settings'], setup: ['settings'], portal: ['settings'], mail: ['settings'] };
const LIB_ORDER: Lib[] = ['settings', 'audit', 'redact', 'sla', 'tickets', 'routing', 'macros', 'reports', 'setup', 'portal', 'mail'];

export interface ToolSpec {
  /** snake_case, one business action. */
  name: string;
  /** Folder under tools/ and file under infra/domains/. */
  domain: string;
  description: string;
  roles: HelpdeskRole[];
  args?: Record<string, ArgSpec>;
  /** What the tool returns inside `data`, in words. Agents and people read this. */
  returns: string;
  reads?: TableName[];
  inserts?: TableName[];
  updates?: TableName[];
  libs?: Lib[];
  /** Native tools this tool calls, as constant name to tool logicalId. They are also in the CALLS map, by logicalId. */
  calls?: Record<string, string>;
  /** Other resources whose tenant id the tool needs (an app, for example), as constant name to logicalId. */
  refs?: Record<string, string>;
  /** Per-stage values baked into the tool, as constant name to stage variable name (autessa.stages.yaml). */
  constants?: Record<string, string>;
}

type Op = 'query' | 'insert' | 'update';

export const leafId = (table: TableName, op: Op): string => `${table}${op[0]!.toUpperCase()}${op.slice(1)}`;

/**
 * The table operations a tool can reach. Staff tools also read StaffMembers, to find the caller's role; customer
 * tools also read Customers, to find the caller's own row.
 */
export function accessOf(spec: ToolSpec): Map<TableName, Set<Op>> {
  const out = new Map<TableName, Set<Op>>();
  const add = (t: TableName, op: Op): void => void (out.get(t) ?? out.set(t, new Set()).get(t)!).add(op);
  if (spec.roles.some((r) => r !== 'customer')) add('StaffMembers', 'query');
  if (spec.roles.includes('customer')) add('Customers', 'query');
  for (const t of spec.reads ?? []) add(t, 'query');
  for (const t of spec.inserts ?? []) add(t, 'insert');
  for (const t of spec.updates ?? []) {
    if (APPEND_ONLY.includes(t)) throw new Error(`Tool ${spec.name} declares an update on ${t}, which is append-only. Tools may only add rows to it.`);
    add(t, 'query');
    add(t, 'update');
  }
  // A library that reads or writes a table needs the tool to declare it, so the declaration stays the whole story.
  const libs = libsOf(spec);
  if (libs.includes('settings') && !out.get('Settings')?.has('query')) throw new Error(`Tool ${spec.name} uses settings, so it must declare reads: ['Settings'].`);
  if (libs.includes('audit') && !out.get('AuditEvents')?.has('insert')) throw new Error(`Tool ${spec.name} uses audit, so it must declare inserts: ['AuditEvents'].`);
  return out;
}

function libsOf(spec: ToolSpec): string[] {
  const want = new Set<Lib>();
  const visit = (l: Lib): void => {
    if (want.has(l)) return;
    want.add(l);
    for (const n of LIB_NEEDS[l] ?? []) visit(n);
  };
  for (const l of spec.libs ?? []) visit(l);
  return [...BASE_LIBS, ...LIB_ORDER.filter((l) => want.has(l))];
}

/** The tool's source: its header, the shared libraries, then its own file. Written to .build/ (ignored by git). */
function composeSource(root: string, spec: ToolSpec, values: Record<string, unknown>): string {
  const tables = [...accessOf(spec)].map(([table, ops]) => {
    const cols = Object.fromEntries(COLUMNS[table].map((c) => [c.name, c.type]));
    const leaves = [...ops].sort().map((op) => `${op}: ${JSON.stringify(`{{ref:${leafId(table, op)}}}`)}`);
    return `  ${table}: { ${leaves.join(', ')}, cols: ${JSON.stringify(cols)} },`;
  });
  const header = [
    `const TOOL = ${JSON.stringify({ name: spec.name, roles: spec.roles })};`,
    ...Object.entries(spec.calls ?? {}).map(([k, id]) => `const ${k} = ${JSON.stringify(`{{ref:${id}}}`)};`),
    `const CALLS = ${JSON.stringify(Object.fromEntries(Object.values(spec.calls ?? {}).map((id) => [id, `{{ref:${id}}}`])))};`,
    ...Object.entries(spec.refs ?? {}).map(([k, id]) => `const ${k} = ${JSON.stringify(`{{ref:${id}}}`)};`),
    ...Object.entries(spec.constants ?? {}).map(([k, v]) => `const ${k} = ${JSON.stringify(String(values[v] ?? ''))};`),
    'const TABLES = {',
    ...tables,
    '};',
  ].join('\n');
  const parts: ShakePart[] = [
    { text: header, root: true },
    ...libsOf(spec).map((l) => ({ text: readFileSync(join(root, 'lib', `${l}.as`), 'utf8'), root: false, key: `lib/${l}.as` })),
    { text: readFileSync(join(root, 'tools', spec.domain, `${spec.name}.as`), 'utf8'), root: true },
  ];
  // Only the library code this tool can reach, so a library change touches only the tools that use what changed. A
  // script that can't be shaken ships whole with a warning, and deploy (or `test --before-deploy`) refuses it.
  // AUTESSA_SHAKE_DEBUG=<tool name> prints what the tool kept whole, kept in part and removed.
  const { script } = shakeScript(parts, { name: spec.name });
  const rel = join('.build', 'tools', spec.domain, `${spec.name}.as`);
  mkdirSync(dirname(join(root, rel)), { recursive: true });
  writeFileSync(join(root, rel), script);
  return rel.split('\\').join('/');
}

const LEAF: Record<Op, { toolType: string; config: (tableId: string) => Record<string, unknown>; inputSchema: Record<string, unknown> }> = {
  query: {
    toolType: 'AUTESSADB_QUERY_TABLE',
    config: (tableId) => ({ tableId, whereGroups: '@@{whereGroups}', orderBy: '@@{orderBy}', pageSize: '@@{pageSize}', cursor: '@@{cursor}', includeTotal: '@@{includeTotal}' }),
    inputSchema: { type: 'object', properties: { whereGroups: { type: 'array' }, orderBy: { type: 'array' }, pageSize: { type: 'integer' }, cursor: { type: 'string' }, includeTotal: { type: 'boolean' } } },
  },
  insert: {
    toolType: 'AUTESSADB_INSERT',
    config: (tableId) => ({ tableId, values: '@@{values}' }),
    inputSchema: { type: 'object', properties: { values: { type: 'object' } }, required: ['values'] },
  },
  update: {
    toolType: 'AUTESSADB_UPDATE',
    config: (tableId) => ({ tableId, rowId: '@@{rowId}', values: '@@{values}' }),
    inputSchema: { type: 'object', properties: { rowId: { type: 'integer' }, values: { type: 'object' } }, required: ['rowId', 'values'] },
  },
};

/** The small native table tools the business tools call. Only the operations some tool declared are created. */
export function leafTools(project: Project, specs: ToolSpec[]): void {
  const wanted = new Set<string>();
  for (const spec of specs) for (const [table, ops] of accessOf(spec)) for (const op of ops) wanted.add(`${table}:${op}`);
  for (const key of [...wanted].sort()) {
    const [table, op] = key.split(':') as [TableName, Op];
    const leaf = LEAF[op];
    new Tool(project, leafId(table, op), {
      description: `Internal: ${op} rows in ${table}. Called only by the tools that declare it.`,
      inputSchema: leaf.inputSchema,
      tool: { toolConfig: { toolType: leaf.toolType, config: leaf.config(table) }, tags: ['app:helpdesk', 'leaf'] },
    });
  }
}

const WHO: Record<HelpdeskRole, string> = { customer: 'signed-in customers', agent: 'agents', lead: 'team leads', admin: 'admins', automation: 'the help desk\'s schedules and triggers', member: 'company members who are not on the desk yet (only the first admin can go further)' };

/** Every tool answers this envelope. `message` is written for people and safe to show as it is. */
const ENVELOPE = (returns: string): Record<string, unknown> => ({
  type: 'object',
  properties: {
    ok: { type: 'boolean' },
    data: { type: 'object', description: `When ok: ${returns}` },
    code: { type: 'string', description: 'When not ok: why, such as NOT_ALLOWED, NOT_FOUND or BAD_INPUT' },
    message: { type: 'string', description: 'When not ok: a plain-language explanation to show the person' },
  },
  required: ['ok'],
});

export function businessTools(project: Project, root: string, specs: ToolSpec[], values: Record<string, unknown> = {}): Map<string, Tool> {
  const seen = new Set<string>();
  const out = new Map<string, Tool>();
  for (const spec of specs) {
    if (seen.has(spec.name)) throw new Error(`Two tools are named ${spec.name}.`);
    seen.add(spec.name);
    const properties = Object.fromEntries(Object.entries(spec.args ?? {}).map(([k, v]) => [k, { type: v.type, description: v.description }]));
    const required = Object.entries(spec.args ?? {}).filter(([, v]) => v.required).map(([k]) => k);
    out.set(spec.name, new Tool(project, spec.name, {
      name: spec.name,
      description: `${spec.description} Returns ${spec.returns} Callable by ${spec.roles.map((r) => WHO[r]).join(', ')}.`,
      source: composeSource(root, spec, values),
      inputSchema: { type: 'object', properties, ...(required.length ? { required } : {}) },
      outputSchema: ENVELOPE(spec.returns),
      tool: { tags: ['app:helpdesk', `domain:${spec.domain}`] },
    }));
  }
  return out;
}

/** Autessa's built-in email tool, called only by reply_to_customer when no support mailbox is linked. */
export function nativeTools(project: Project): void {
  new Tool(project, 'SendEmail', {
    description: 'Internal: send one email from Autessa. Called only by reply_to_customer, when no support mailbox is linked.',
    inputSchema: { type: 'object', properties: { to: { type: 'string' }, subject: { type: 'string' }, body: { type: 'string' } }, required: ['to', 'subject', 'body'] },
    tool: { toolConfig: { toolType: 'SEND_EMAIL', config: { recipientEmail: '@@{to}', subject: '@@{subject}', messageBody: '@@{body}' } }, tags: ['app:helpdesk'] },
  });
  mailTools(project);
}

/**
 * The support mailbox's Gmail and Outlook tools, one native tool per action. The mailbox (connectorId) is passed in
 * at run time from the desk's settings, so an admin links a mailbox in the set-up guide with no deploy. A deploy
 * can't create the mailbox connection itself: a person connects the account in Autessa, and the guide saves its id.
 * Only the business tools that declare one in `calls` can reach it.
 */
const MAIL_TOOLS: Array<{ id: string; toolType: string; settings: Record<string, 'string' | 'integer' | 'array'>; required: string[]; what: string }> = [
  { id: 'GmailListUnread', toolType: 'GMAIL_LIST_UNREAD', settings: { maxResults: 'integer' }, required: [], what: 'list unread emails in the support mailbox (Gmail)' },
  { id: 'GmailMarkAsRead', toolType: 'GMAIL_MARK_AS_READ', settings: { messageId: 'string' }, required: ['messageId'], what: 'mark one email read (Gmail)' },
  { id: 'GmailMoveToLabel', toolType: 'GMAIL_MOVE_TO_LABEL', settings: { messageId: 'string', addLabelIds: 'array', removeLabelIds: 'array' }, required: ['messageId'], what: 'file one email under a label (Gmail)' },
  { id: 'GmailSendEmail', toolType: 'GMAIL_SEND_EMAIL', settings: { to: 'string', subject: 'string', body: 'string' }, required: ['to', 'subject', 'body'], what: 'send one email from the support mailbox (Gmail)' },
  { id: 'GmailCreateDraftReply', toolType: 'GMAIL_CREATE_DRAFT_REPLY', settings: { originalMessageId: 'string', replyBody: 'string' }, required: ['originalMessageId', 'replyBody'], what: 'draft a reply in an email thread (Gmail)' },
  { id: 'GmailSendDraft', toolType: 'GMAIL_SEND_DRAFT', settings: { draftId: 'string' }, required: ['draftId'], what: 'send a drafted reply (Gmail)' },
  { id: 'OutlookListUnread', toolType: 'OUTLOOK_LIST_UNREAD', settings: { maxResults: 'integer' }, required: [], what: 'list unread emails in the support mailbox (Outlook)' },
  { id: 'OutlookGetMessage', toolType: 'OUTLOOK_GET_MESSAGE_BY_ID', settings: { messageId: 'string' }, required: ['messageId'], what: 'read one email with its text and conversation (Outlook)' },
  { id: 'OutlookMarkAsRead', toolType: 'OUTLOOK_MARK_AS_READ', settings: { messageId: 'string' }, required: ['messageId'], what: 'mark one email read (Outlook)' },
  { id: 'OutlookMoveToFolder', toolType: 'OUTLOOK_MOVE_TO_FOLDER', settings: { messageId: 'string', destinationFolderId: 'string' }, required: ['messageId', 'destinationFolderId'], what: 'file one email in a folder (Outlook)' },
  { id: 'OutlookSendEmail', toolType: 'OUTLOOK_SEND_EMAIL', settings: { to: 'string', subject: 'string', body: 'string' }, required: ['to', 'subject', 'body'], what: 'send one email from the support mailbox (Outlook)' },
  { id: 'OutlookCreateDraftReply', toolType: 'OUTLOOK_CREATE_DRAFT_REPLY', settings: { messageId: 'string', body: 'string' }, required: ['messageId', 'body'], what: 'draft a reply in an email conversation (Outlook)' },
  { id: 'OutlookSendDraft', toolType: 'OUTLOOK_SEND_DRAFT', settings: { messageId: 'string' }, required: ['messageId'], what: 'send a drafted reply (Outlook)' },
];

export function mailTools(project: Project): void {
  for (const m of MAIL_TOOLS) {
    const settings: Record<string, 'string' | 'integer' | 'array'> = { connectorId: 'string', ...m.settings };
    new Tool(project, m.id, {
      description: `Internal: ${m.what}. The mailbox is the connectorId saved in the desk's settings. Called only by the tools that declare it.`,
      inputSchema: { type: 'object', properties: Object.fromEntries(Object.entries(settings).map(([k, t]) => [k, { type: t }])), required: ['connectorId', ...m.required] },
      tool: { toolConfig: { toolType: m.toolType, config: Object.fromEntries(Object.keys(settings).map((k) => [k, `@@{${k}}`])) }, tags: ['app:helpdesk', 'leaf', 'mail'] },
    });
  }
}
