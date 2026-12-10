/**
 * A help desk for a B2B software company, built with the Autessa CDK.
 *
 *   infra/schema.ts        every table's columns
 *   infra/tables.ts        the tables, and who sees which rows
 *   infra/domains/*.ts     the tools, one per business action, grouped by domain: who may call each, and which tables it touches
 *   infra/automation.ts    triggers and the SLA schedule
 *   infra/agent.ts         Triage: suggests a priority and a reply for each new ticket, with the firewall on
 *   infra/apps.ts          the staff desk and the customer portal
 *
 * Try it locally with `npx autessa-cdk dev`, test it with `npx autessa-cdk test`, and preview a deploy with
 * `npx autessa-cdk diff --stage dev`.
 */
import { Project, type ProjectContext } from '@autessa/cdk';
import { ALL_TOOLS, agent, apps, automation, businessTools, leafTools, nativeTools, tables } from './infra';

export default function helpdesk(context: ProjectContext = {}): Project {
  const project = new Project({ name: 'helpdesk', description: 'A help desk: accounts with SLAs, routing, an audit trail, credits with approval, reports, a triage agent, a staff desk and a customer portal' });
  const portalSlug = project.variable('portalSlug', { description: 'The web address of the customer portal', default: 'quillfeather-support' });
  project.variable('firstAdminEmail', { description: 'The Autessa sign-in email of the person who sets the desk up. Only they can run the first-run setup.' });
  project.variable('autessaWebAddress', { description: 'Where people sign in to Autessa. The set-up guide links there to connect the support mailbox.', default: 'https://builder.autessa.com' });

  const data = tables(project);
  leafTools(project, ALL_TOOLS);
  nativeTools(project);
  const helpdeskTools = businessTools(project, process.cwd(), ALL_TOOLS, {
    firstAdminEmail: context.variables?.['firstAdminEmail'] ?? 'admin@quillfeather.example',
    autessaWebAddress: context.variables?.['autessaWebAddress'] ?? 'https://builder.autessa.com',
  });
  automation(project, helpdeskTools, data.table);
  const triage = agent(project, helpdeskTools.get('search_articles')!);
  apps(project, { specs: ALL_TOOLS, tools: helpdeskTools, triage, customers: data.table.Customers, portalSlug: portalSlug.token });

  return project;
}
