/**
 * The two React apps, sharing the same tables through the same tools. Each app's autessa.config.json names the tools
 * and agent it calls as {{ref:...}}, and the deploy fills in the tenant's ids.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { App, type Agent, type Project, type Table, type Tool } from '@autessa/cdk';
import { assertPortalUsesToolsOnly } from './boundary';
import type { ToolSpec } from './define';

/**
 * Writes the app's autessa.config.json from the tools it may call, so the app's list and the declarations can't drift.
 * The file only changes when a tool is added or removed.
 */
function writeAppConfig(dir: string, tools: Tool[], agents: Agent[]): void {
  const refs = (items: Array<{ logicalId: string }>): Record<string, string> => Object.fromEntries(items.map((i) => [i.logicalId, `{{ref:${i.logicalId}}}`]));
  const body = JSON.stringify({ version: '1.0.0', tables: {}, agents: refs(agents), managers: {}, tools: refs(tools), scheduledJobs: {} }, null, 2) + String.fromCharCode(10);
  const file = join(dir, 'autessa.config.json');
  const current = existsSync(file) ? readFileSync(file, 'utf8').split(String.fromCharCode(13)).join('') : '';
  if (current !== body) writeFileSync(file, body);
}

export function apps(project: Project, deps: { specs: ToolSpec[]; tools: Map<string, Tool>; triage: Agent; customers: Table; portalSlug: string }): { staffDesk: App; customerPortal: App } {
  const callableBy = (role: 'customer' | 'staff'): Tool[] =>
    deps.specs
      .filter((s) => (role === 'customer' ? s.roles.includes('customer') : s.roles.some((r) => r === 'agent' || r === 'lead' || r === 'admin' || r === 'member')))
      .filter((s) => s.domain !== 'routing')
      .map((s) => deps.tools.get(s.name)!);

  // For your team: only members of your Autessa company can open it, and it acts as whoever is signed in, so it needs
  // no grants. What each person may do is checked by each tool from their role on the desk.
  const staffTools = callableBy('staff');
  writeAppConfig('apps/staff-desk', staffTools, [deps.triage]);
  const staffDesk = new App(project, 'StaffDesk', {
    name: 'Help desk',
    dir: 'apps/staff-desk',
    auth: { mode: 'COMPANY_MEMBERS' },
    tools: staffTools,
    agents: [deps.triage],
  });

  // For your customers: they sign up and sign in with email and password on the portal's sign-in page, against the
  // Customers table. Its grants are exactly the tools a signed-in customer may run, applied on every deploy; it gets no
  // direct table access, so every read and write goes through a tool that checks whose record it is.
  const portalTools = callableBy('customer');
  const portalGrants = { tools: portalTools };
  writeAppConfig('apps/customer-portal', portalTools, []);
  // A public app never calls a table: checked on every build (infra/boundary.ts).
  assertPortalUsesToolsOnly('apps/customer-portal', portalGrants, deps.specs);
  const customerPortal = new App(project, 'CustomerPortal', {
    name: 'Quillfeather support',
    dir: 'apps/customer-portal',
    auth: { mode: 'CUSTOM_AUTH', publicSlug: deps.portalSlug, authTableName: 'helpdesk_customers', enabledProviders: ['PASSWORD'], sessionDurationHours: 12 },
    tables: [deps.customers],
    tools: portalTools,
    grants: portalGrants,
  });
  return { staffDesk, customerPortal };
}
