// Asks the Triage agent for a priority and a reply. It answers "Priority: X" then "Reply:" and the text.
import { AgentService } from './autessa/services';
import { getAutessaResourceId } from './autessa/utilities';
import type { Priority, Ticket } from './api';

export interface Suggestion {
  priority: Priority | null;
  reply: string;
}

const PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT'] as const;

export function parseSuggestion(text: string): Suggestion {
  const p = /priority:\s*(low|normal|high|urgent)/i.exec(text);
  const priority = p ? (p[1]!.toUpperCase() as Priority) : null;
  const r = /reply:\s*\n?([\s\S]*)$/i.exec(text);
  const reply = (r ? r[1]! : text.replace(/priority:.*\n?/i, '')).trim();
  return { priority: priority && (PRIORITIES as readonly string[]).includes(priority) ? priority : null, reply };
}

/** `firstMessage` is the customer's opening message; it was cleaned of sensitive values before it was stored. */
export async function askTriage(ticket: Ticket, firstMessage: string): Promise<Suggestion> {
  const message = [
    `New ticket #${ticket.id} from ${ticket.customer?.name ?? 'a customer'}${ticket.account ? ` (${ticket.account.name})` : ''}.`,
    `Subject: ${ticket.subject}`,
    '',
    firstMessage || '(no description)',
  ].join('\n');
  const { text } = await AgentService.ask(getAutessaResourceId('agents', 'Triage'), message);
  return parseSuggestion(text);
}
