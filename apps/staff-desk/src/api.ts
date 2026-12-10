// Calls the help desk's tools. Every tool answers { ok: true, data } or { ok: false, code, message }, and message
// is written for people, so it can be shown as it is.
import { ToolService } from './autessa/services';
import { getAutessaResourceId } from './autessa/utilities';

export class ToolError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
  }
}

const GENERIC = 'Something went wrong on our side. Please try again in a moment.';

function toVariables(args: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(args)) {
    if (v === undefined || v === null || v === '') continue;
    out[k] = typeof v === 'object' ? JSON.stringify(v) : String(v);
  }
  return out;
}

export async function callTool<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  let raw: unknown;
  try {
    const response = await ToolService.executeTool({ toolId: getAutessaResourceId('tools', name), variables: toVariables(args) });
    if (response.errors && response.errors.length) {
      console.error(name, response.errors);
      throw new ToolError('FAILED', GENERIC);
    }
    raw = response.result;
  } catch (e) {
    if (e instanceof ToolError) throw e;
    console.error(name, e);
    throw new ToolError('NETWORK', 'We could not reach the server. Check your connection and try again.');
  }
  let body: { ok?: boolean; data?: T; code?: string; message?: string } | null = null;
  try {
    body = typeof raw === 'string' ? JSON.parse(raw) : (raw as typeof body);
  } catch {
    console.error(name, 'unreadable reply');
  }
  if (!body || body.ok !== true) throw new ToolError(body?.code ?? 'FAILED', body?.message ?? GENERIC);
  return body.data as T;
}

export const errorText = (e: unknown): string => (e instanceof Error ? e.message : GENERIC);
export const errorCode = (e: unknown): string => (e instanceof ToolError ? e.code : 'FAILED');

export type Status = 'NEW' | 'OPEN' | 'WAITING' | 'SOLVED';
export type Priority = 'URGENT' | 'HIGH' | 'NORMAL' | 'LOW';
export type SlaState = 'ON_TRACK' | 'AT_RISK' | 'BREACHED';
export type Role = 'agent' | 'lead' | 'admin' | 'automation';

export interface Profile {
  email: string;
  name: string;
  role: Role;
  team: { id: number; name: string } | null;
}

export interface Ticket {
  id: number;
  subject: string;
  category: string;
  status: Status;
  priority: Priority;
  channel: string;
  team: { id: number; name: string } | null;
  assignee: { email: string; name: string } | null;
  customer: { id: number; name: string; email: string } | null;
  account: { id: number; name: string; tier: string } | null;
  openedAt: string | null;
  updatedAt: string | null;
  lastMessageAt: string | null;
  firstResponseDue: string | null;
  resolutionDue: string | null;
  firstRespondedAt: string | null;
  resolvedAt: string | null;
  slaState: SlaState;
}

export interface Message {
  id: number;
  visibility: 'PUBLIC' | 'INTERNAL';
  authorKind: 'CUSTOMER' | 'STAFF';
  authorName: string;
  authorEmail: string | null;
  body: string;
  redactedCount: number;
  sentAt: string | null;
}

export interface ActivityEvent {
  id: number;
  action: string;
  summary: string;
  actorEmail: string;
  actorRole: string;
  at: string | null;
}

export interface StaffPerson {
  id: number;
  email: string;
  name: string;
  role: 'AGENT' | 'LEAD' | 'ADMIN';
  active: boolean;
  teamId: number | null;
}

export interface Team {
  id: number;
  name: string;
  description: string;
  active: boolean;
  members: StaffPerson[];
}

export interface Macro {
  id: number;
  title: string;
  body: string;
  active: boolean;
}

export interface Credit {
  id: number;
  amountCents: number;
  reason: string;
  status: 'PENDING' | 'APPLIED' | 'DECLINED';
  requestedBy: string;
  requestedAt: string | null;
  decidedBy: string | null;
  decidedAt: string | null;
  note: string;
}

export const TIERS = ['ENTERPRISE', 'BUSINESS', 'STANDARD'] as const;
export const CATEGORIES = ['ACCOUNT', 'BILLING', 'SYNC', 'SHARING', 'OTHER'] as const;

// ---- The set-up guide ---------------------------------------------------------------------------------------------
export type StepKey = 'company' | 'team' | 'portal' | 'email';
export type StepState = 'DONE' | 'SKIPPED' | 'TODO';
export type MailProvider = 'GMAIL' | 'OUTLOOK';

export interface CompanyProfile {
  companyName: string;
  supportTeamName: string;
  logoUrl: string;
  brandColor: string;
  timeZone: string;
  businessDays: string[];
  businessHoursStart: string;
  businessHoursEnd: string;
  ticketPrefix: string;
}

export interface SetupStatus {
  onDesk: boolean;
  canSetUp: boolean;
  email?: string;
  completedAt?: string | null;
  steps?: Array<{ key: StepKey; label: string; skippable: boolean; state: StepState }>;
  company?: CompanyProfile;
  team?: { people: number; teams: number };
  portal?: { domain: string | null; state: DomainState | null; liveUrl: string | null };
  mailbox?: MailboxStatus;
  links?: Record<MailProvider, string>;
}

export interface MailboxStatus {
  provider: MailProvider | null;
  address: string | null;
  folderName: string | null;
  testSentAt: string | null;
  lastCheckedAt: string | null;
  lastError: string | null;
}

export type DomainState = 'WAITING' | 'SETTING_UP' | 'LIVE' | 'FAILED' | 'OFF';
export interface DnsRecord { type: 'CNAME' | 'TXT'; name: string; value: string; purpose: string }
export interface PortalDomain {
  id: string;
  domain: string;
  state: DomainState;
  headline: string;
  next: string;
  records: DnsRecord[];
  liveUrl: string | null;
  detail: string | null;
}

export interface MailAccount { connectorId: string; name: string; address: string | null; active: boolean; linked: boolean }
export interface MailboxCheck { linked: boolean; read: number; created: number[]; added: number[]; skipped: number; problem?: string }

export const loadSetupStatus = (): Promise<SetupStatus> => callTool<SetupStatus>('get_setup_status');
