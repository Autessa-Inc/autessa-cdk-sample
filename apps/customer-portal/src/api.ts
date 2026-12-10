// Calls the help desk's tools. Every tool answers { ok: true, data } or { ok: false, code, message }, and message
// is written for people, so it can be shown as it is. The same file is in both apps, because each app is
// deployed on its own.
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

export type Status = 'NEW' | 'OPEN' | 'WAITING' | 'SOLVED';

/** The wording and choices the portal shows, from the desk's settings (get_portal_settings). */
export interface PortalSettings {
  companyName: string;
  supportTeamName: string;
  productName: string;
  logoUrl: string | null;
  brandColor: string;
  /** Days as MON..SUN, times as HH:mm in timeZone. */
  hours: { days: string[]; start: string; end: string; timeZone: string } | null;
  supportEmail: string | null;
  welcome: string;
  csatQuestion: string;
  csatThanks: string;
  categories: Array<{ value: string; label: string }>;
}

/** A row in My tickets (my_tickets). Times are UTC; the screens show them in local time. */
export interface MyTicket {
  id: number;
  subject: string;
  category: string;
  status: Status;
  openedAt: string | null;
  lastMessageAt: string | null;
  rated: boolean;
}

export interface Message {
  id: number;
  fromYou: boolean;
  authorName: string;
  body: string;
  sentAt: string | null;
}

/** One ticket with its public conversation (get_my_ticket). Internal notes never reach the portal. */
export interface TicketDetail {
  ticket: Omit<MyTicket, 'rated'>;
  messages: Message[];
  rating: { score: number; comment: string; ratedAt: string } | null;
  canRate: boolean;
}

export interface Article {
  id: number;
  title: string;
  category: string;
  body: string;
}
