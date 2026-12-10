/**
 * Time-based and event-based work. Each automatic step is a small tool (tools/routing/), run as the deploying user,
 * who must be on the desk as an Admin or Automation staff member.
 *
 * - A new ticket is routed and gets its SLA due times (table trigger on Tickets).
 * - A customer's reply opens a waiting or solved ticket again (table trigger on Messages).
 * - Every three minutes, new emails in the support mailbox become tickets or replies (schedule).
 * - Every five minutes, SLA states move to At risk or Breached as time passes (schedule).
 */
import { ScheduledEvent, Trigger, type Project, type Table, type Tool } from '@autessa/cdk';
import type { TableName } from './schema';

export function automation(project: Project, tools: Map<string, Tool>, table: Record<TableName, Table>): void {
  const tool = (name: string): Tool => tools.get(name)!;

  new Trigger(project, 'OnTicketCreated', {
    description: 'Route each new ticket and set its SLA due times',
    table: table.Tickets,
    type: 'ROW_INSERTED',
    condition: { event: 'INSERT' },
    action: { tool: tool('route_new_ticket'), config: { toolExecutionRequest: { variables: { ticketId: '@@{id}' } }, continueOnError: false } },
  });

  new Trigger(project, 'OnCustomerReply', {
    description: 'Open a waiting or solved ticket again when its customer replies',
    table: table.Messages,
    type: 'ROW_INSERTED',
    condition: { event: 'INSERT', filterMode: 'SPECIFIED_COLUMNS', columnFilters: [{ columnName: 'author_kind', operator: 'EQUALS', compareValue: { textValue: 'CUSTOMER' } }] },
    action: { tool: tool('reopen_on_customer_reply'), config: { toolExecutionRequest: { variables: { messageId: '@@{id}' } }, continueOnError: false } },
  });

  new ScheduledEvent(project, 'CheckSupportMailbox', {
    target: tool('check_support_mailbox'),
    config: {
      eventName: 'CheckSupportMailbox',
      actionType: 'INVOKE_TOOL',
      scheduleSpec: { pattern: 'EVERY', every: { value: 3, unit: 'MINUTES' } },
      toolConfig: { toolExecutionRequest: { toolId: 'check_support_mailbox', variables: {} } },
    },
  });

  new ScheduledEvent(project, 'RefreshSlaStates', {
    target: tool('refresh_sla_states'),
    config: {
      eventName: 'RefreshSlaStates',
      actionType: 'INVOKE_TOOL',
      scheduleSpec: { pattern: 'EVERY', every: { value: 5, unit: 'MINUTES' } },
      toolConfig: { toolExecutionRequest: { toolId: 'refresh_sla_states', variables: {} } },
    },
  });
}
