import type { ArgSpec, ArgType, HelpdeskRole, ToolSpec } from '../define';

export const req = (type: ArgType, description: string): ArgSpec => ({ type, description, required: true });
export const opt = (type: ArgType, description: string): ArgSpec => ({ type, description });

/** Everyone who works the desk. Agents and leads are limited to their own team's tickets inside each tool. */
export const STAFF: HelpdeskRole[] = ['agent', 'lead', 'admin'];
/** Team leads and admins: reassign across teams, approve credits, see reports. */
export const LEADS: HelpdeskRole[] = ['lead', 'admin'];
/** Admins: SLA policies, routing rules, macros, teams, staff and settings. */
export const ADMIN: HelpdeskRole[] = ['admin'];
export const CUSTOMER: HelpdeskRole[] = ['customer'];
/** Runs from schedules and table triggers, as the deploying user; an admin may run it again by hand. */
export const AUTOMATION: HelpdeskRole[] = ['automation', 'admin'];

export function inDomain(domain: string, specs: Array<Omit<ToolSpec, 'domain'>>): ToolSpec[] {
  return specs.map((s) => ({ ...s, domain }));
}

export const TICKET_ID = req('integer', 'The ticket number');
