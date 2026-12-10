/**
 * The tables, and who sees which rows.
 *
 * Two kinds of people reach them, always through tools:
 * - Staff: members of your Autessa company. Row security lets them read the desk's tables; what each staff member may
 *   change depends on their role in StaffMembers (agent, team lead, admin) and is checked by every tool.
 * - Customers: people signed in to the customer portal. Each sees only their own row in Customers, their own tickets,
 *   the public messages on them, their own ratings, published articles and public settings. Nothing else.
 *
 * Row security is enforced by Autessa on every read and write, so a tool that forgets a filter still can't show a
 * customer another customer's ticket, or an internal note.
 */
import { Role, Table, type Project, type RlsPolicyProps } from '@autessa/cdk';
import { APPEND_ONLY, COLUMNS, TABLE_NAMES, tableName, type TableName } from './schema';

export interface Tables {
  table: Record<TableName, Table>;
  staff: Role;
  customer: Role;
}

type Predicate = Record<string, unknown>;
const when = (...pairs: Array<[string, unknown]>): Predicate => ({
  whereGroups: [{ logicalOperator: 'AND', conditions: pairs.map(([columnName, value]) => ({ columnName, operator: 'EQUALS', value })) }],
});
const everyRow: Predicate = { whereGroups: [] };
// The signed-in portal visitor's row id in Customers, filled in by Autessa. Callers can't supply it.
const ME = '$CURRENT_CUSTOMAPP_USER_ID';
// A table with no policy for a role is open to that role, so tables customers must never read get one that matches nothing.
const noRows = when(['id', -1]);

/** What a signed-in customer may reach in each table. Tables not listed match no rows for them. */
const CUSTOMER_ACCESS: Partial<Record<TableName, { operations: Array<'READ' | 'WRITE'>; predicate: Predicate; hidden?: string[] }>> = {
  Customers: { operations: ['READ'], predicate: when(['id', ME]), hidden: ['password_hash'] },
  // WRITE so the portal's create_ticket can add the customer's own ticket; tools decide which columns they set.
  Tickets: { operations: ['READ', 'WRITE'], predicate: when(['customer_id', ME]), hidden: ['assignee_email', 'email_thread_id', 'email_reply_to_id'] },
  // Public messages on their own tickets only. An internal note never matches, for reads or writes.
  Messages: { operations: ['READ', 'WRITE'], predicate: when(['customer_id', ME], ['visibility', 'PUBLIC']), hidden: ['author_email', 'email_message_id'] },
  CsatRatings: { operations: ['READ', 'WRITE'], predicate: when(['customer_id', ME]) },
  Articles: { operations: ['READ'], predicate: when(['published', true]) },
  Settings: { operations: ['READ'], predicate: when(['public', true]) },
};

/** Staff read every table. Ratings are the customer's words, so staff can't write them. */
const STAFF_READ_ONLY: TableName[] = ['CsatRatings'];

export function tables(project: Project): Tables {
  const staff = new Role(project, 'Staff', {
    name: 'helpdesk_staff',
    description: 'Members of the company. Reads the help desk tables; each tool checks the staff role (agent, team lead, admin) before it changes anything.',
    assignments: [{ company: true }],
  });
  const customer = new Role(project, 'Customer', {
    name: 'helpdesk_customer',
    description: 'People signed in to the customer portal. Sees only their own tickets, public replies and ratings.',
  });

  const table = {} as Record<TableName, Table>;
  for (const id of TABLE_NAMES) {
    const c = CUSTOMER_ACCESS[id];
    const customerPolicy: RlsPolicyProps = c
      ? { roles: [customer], operations: c.operations, predicate: c.predicate, ...(c.hidden ? { columnRules: c.hidden.map((columnName) => ({ columnName, visibility: 'HIDDEN', writable: false })) } : {}) }
      : { roles: [customer], operations: ['READ'], predicate: noRows };
    table[id] = new Table(project, id, {
      name: tableName(id),
      columns: COLUMNS[id],
      ...(id === 'Customers' ? { indexes: [{ columns: ['email'], unique: true }] } : {}),
      ...(APPEND_ONLY.includes(id) ? { appendOnly: true } : {}),
      tags: ['app:helpdesk'],
      rowLevelSecurity: {
        staff: { roles: [staff], operations: STAFF_READ_ONLY.includes(id) ? ['READ'] : ['READ', 'WRITE'], predicate: everyRow },
        customer: customerPolicy,
      },
    });
  }
  return { table, staff, customer };
}
