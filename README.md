# autessa-cdk-sample

A complete help desk built with the Autessa CDK, for Quillfeather, a fictional B2B software company. Customers open tickets in a portal. Agents, team leads and admins work them in a staff desk with SLAs, routing, an audit trail, approvals and reports, and a Triage agent suggests a priority and a reply. It is the Autessa CDK (Cloud Development Kit) used for a real, multi-tenant application: 14 tables, 112 tools, an agent with a firewall policy, two React apps, row security, triggers and schedules, and 138 offline tests. Run it on your laptop with no account, then deploy it to one Autessa tenant or many.

The Autessa CDK is infrastructure as code for Autessa, the enterprise platform for building, securing and running AI agents in production. This sample uses the TypeScript CDK, [`@autessa/cdk`](https://www.npmjs.com/package/@autessa/cdk); the same CDK comes for Python and Java (see [the Autessa CDK in every language](#the-autessa-cdk-in-every-language)).

> Click "Use this template" to start your own copy.

**Site:** https://autessa-inc.github.io/autessa-cdk-sample/ | **Docs:** https://docs.autessa.com | **Get an API key:** https://builder.autessa.com/get-api-key | See your credits and limits in [Usage & limits](https://builder.autessa.com/company/usage).

## Contents

- [Try it](#try-it)
- [How Autessa works](#how-autessa-works)
- [The help desk in depth](#the-help-desk-in-depth)
- [Feature tour](#feature-tour)
- [What's inside](#whats-inside)
- [The Autessa CDK in depth](#the-autessa-cdk-in-depth)
- [What this sample shows about building on Autessa](#what-this-sample-shows-about-building-on-autessa)
- [Other languages](#other-languages)
- [Troubleshooting](#troubleshooting)
- [Glossary](#glossary)
- [Autessa open source](#autessa-open-source)
- [License](#license)

## Try it

You need Node 20 or later.

```bash
git clone https://github.com/Autessa-Inc/autessa-cdk-sample.git   # or "Use this template" on GitHub
cd autessa-cdk-sample
npm ci
```

**1. Run it locally, no account needed**

```bash
npx autessa-cdk dev
```

The staff desk opens at http://localhost:5400/ and the customer portal at http://localhost:5401/, with made-up sample data: five accounts across three tiers, three teams, a dozen tickets in every SLA state, saved replies, a credit waiting for approval and customer ratings. The bar at the top of each app switches who you're signed in as: an agent, a team lead, the admin, a customer from one of the accounts, or nobody. Tools run on your machine against a local Autessa. Press Ctrl+C to stop.

The demo desk's set-up guide is half done, so Alex Kim (the admin) lands in it at the portal address step; agents and team leads see the desk. To see what a brand-new tenant looks like right after the first deploy, start it empty and sign in as the first admin:

```bash
HELPDESK_EMPTY_TENANT=1 npx autessa-cdk dev
```

On Windows (PowerShell):

```powershell
$env:HELPDESK_EMPTY_TENANT = "1"
npx autessa-cdk dev
Remove-Item Env:HELPDESK_EMPTY_TENANT    # after you stop it, so the next dev run has the sample data again
```

Locally, Autessa's custom-domain and mailbox services are stand-ins (`seed/platform-stubs.ts`): a new portal address is verified after two checks, there is a Gmail and an Outlook account to pick, and the support mailbox has two unread emails, a new conversation and a reply, for **Check for new emails now** to turn into tickets. Emails the desk sends are printed in the dev server's log. `--port 5500` serves the apps from another port.

**2. Run the tests, offline**

```bash
npx autessa-cdk test
```

```
Staff desk tickets
  ok   an agent's ticket list has only their team's tickets
  ok   an agent can't open another team's ticket
  ...
Customer portal
  ok   internal notes never reach the customer
  ...
Credits and approvals
  ok   nobody approves their own credit
  ...
138 passed, 0 failed
```

The agent's model is stubbed in the tests, so they need no key and give the same result every time. `npm test` also builds the project and runs `tests/portal-boundary.test.mjs`, which checks in the built manifest that the customer portal is granted tools and nothing else.

**3. Talk to the agent**

```bash
npx autessa-cdk chat Triage --stub
```

`--stub` answers from a local stand-in (`seed/triage-stub.ts`). Without it, the agent runs on Autessa's models while its tools still run on your machine. That needs `AUTESSA_API_KEY`: a developer key made by a company admin (the free key from [Get a free API key](https://builder.autessa.com/get-api-key), if you signed up yourself), or an API key from Settings → API keys with the "Run agents locally" permission.

**4. Deploy to your tenant**

A company admin creates a deploy key in Autessa under Settings → Deploy keys, with "Preview changes" and "Deploy". In `autessa.stages.yaml`, put your tenant's id in the `dev` stage and your own Autessa sign-in email as `firstAdminEmail`, then:

```bash
export AUTESSA_DEPLOY_KEY_DEV="<deploy key>"
npx autessa-cdk test --before-deploy --stage dev
npx autessa-cdk diff --stage dev
npx autessa-cdk deploy --stage dev --allow-widen
```

On Windows (PowerShell):

```powershell
$env:AUTESSA_DEPLOY_KEY_DEV = "<deploy key>"
npx autessa-cdk test --before-deploy --stage dev
npx autessa-cdk diff --stage dev
npx autessa-cdk deploy --stage dev --allow-widen
```

`diff` shows what would be created. The customer portal's grants let signed-in customers run seven tools, which `diff` marks **WIDENS ACCESS**, so the first deploy needs `--allow-widen`. Review the diff first. After the deploy, open the Triage agent in Autessa and publish it (`deploy` prints the agents to publish again).

**5. Set it up in the staff desk.** A deploy creates tables, not rows. Open the staff desk as `firstAdminEmail` and choose **Set up the help desk**: it adds you as an admin with a Support team, the default SLA policies, a catch-all routing rule and the default settings, then the set-up guide walks you through:

1. **Your company**: names, logo, brand color, time zone and business hours. The portal shows them.
2. **Team**: add the people who answer tickets, with their role and team.
3. **Customer portal address**: enter an address such as `support.yourcompany.com`; the guide shows the exact DNS records to create (with copy buttons), and **Check** tells you when it is verified.
4. **Support email**: choose Gmail or Outlook, **Connect in Autessa** (it opens Autessa's connector page in a new tab, where you sign in to the mailbox), pick it, and send a test email. From then on, new emails to it become tickets every three minutes, replies join their ticket, and your team's replies go out from that address.
5. **Review and finish.**

Any step but the first can be skipped. Until set-up is finished, admins land in the guide when they open the desk ("Finish later" hides it for the session); afterwards each step opens again from **Settings**. If your people sign in to Autessa somewhere other than https://builder.autessa.com, set the stage variable `autessaWebAddress` so **Connect in Autessa** opens the right page.

**6. Optional: deploy from GitHub**

`.github/workflows/deploy.yml` previews every pull request and deploys on merge to `main` (`dev`, then `prod`). Pull requests only get preview keys; the deploy keys live in GitHub environments. The comments at the top of the file list the secrets to add. The deploy jobs don't pass `allow-widen`, so a CI deploy that widens access stops with exit code 3: do the first deploy of each stage from your machine as in step 4, or add `allow-widen: 'true'` under `with:` in a deploy job once you've reviewed the diff (see [CI](#ci)).

The rest of this page is the full guide: how Autessa works, every feature in depth, and the Autessa CDK.

## How Autessa works

### What Autessa is

Autessa is an enterprise platform for building, securing and running AI agents in production. You build agents, tools, tables and apps in Autessa, and they run there, with Autessa's services around them: an AI firewall, PII redaction, retrieval, messaging, phone lines, approvals, evals, payments and synthetic data. This sample builds a whole application out of Autessa resources and manages every one of them with the Autessa CDK.

| Where | Address |
|---|---|
| The Autessa web app | https://builder.autessa.com |
| The API (base URL) | https://api.autessa.com |
| Docs | https://docs.autessa.com |
| Get a free developer key | https://builder.autessa.com/get-api-key |
| Credits and limits | https://builder.autessa.com/company/usage ("Usage & limits") |

### Companies, tenants and members

- **Company.** Everything in Autessa belongs to a company. When you sign up, you get a company of your own, and you are its **company admin**.
- **Tenant.** One company's space in Autessa, with its own tables, tools, agents, apps, keys and settings. The CDK names a tenant by its id in `autessa.stages.yaml` (`tenant: tn_your_dev_tenant` here, until you put yours in). One project can be deployed to many tenants: a dev and a prod tenant, or one tenant per customer.
- **Members, teams and company roles.** People are members of the company. They can be put in teams (also called groups) and given company roles such as `Developer`. The staff desk is for members: it uses the app sign-in mode `COMPANY_MEMBERS`.
- **App users.** People who are not members, such as this help desk's customers, sign in to an app with its own sign-in page. The customer portal uses `CUSTOM_AUTH` against the `helpdesk_customers` table.
- **Company admin.** A company admin creates API keys and deploy keys, and is the person who usually runs the first deploy.

### The resources this sample uses

| Resource | What it is | In this sample |
|---|---|---|
| **Tables** (AutessaDB) | Typed data tables, with row security and masked or hidden columns | 14 tables, `helpdesk_*` ([Tables](#tables)) |
| **Tools** | Programs agents, apps and other tools call. A tool is an AutessaScript file (`.as`) or a built-in tool type such as a table query or an email send | 62 business tools, 36 table tools, 1 email tool, 13 Gmail and Outlook tools ([Tools](#tools)) |
| **Agents** | AI agents with instructions, a model, tools and a firewall policy | `Triage` ([The Triage agent](#the-triage-agent)) |
| **Firewall policies** | The AI Application Firewall's settings for an agent | `TriageFirewall` |
| **Apps** | React apps hosted by Autessa, with a sign-in mode and grants | `StaffDesk`, `CustomerPortal` ([The apps](#the-apps)) |
| **Roles and row-level security** | Which rows of each table a role sees or changes | `Staff`, `Customer` ([Roles and row security](#roles-and-row-security)) |
| **Triggers and scheduled events** | Work started when a row is added, or on a timer | `OnTicketCreated`, `OnCustomerReply`, `CheckSupportMailbox`, `RefreshSlaStates` ([Automation](#automation)) |

**AutessaScript** is the language of Autessa tools: modern JavaScript, run synchronously in a sandbox, with no `import`, filesystem, network or timers. A tool reads its inputs with `variables.get('name')` (inputs arrive as strings) and answers with `response.setResponse(...)`. It reaches Autessa through helpers such as `tools.invokeById(...)` (call another tool), `autessa.*` (platform services) and `secrets.*`. Every tool in this sample reads its inputs through `Input.*` in `lib/core.as`, which wraps `variables.get` with type checks and plain-language errors.

### The three kinds of key

| Key | Format | Who creates it, and where | What it is for here |
|---|---|---|---|
| **Developer key** | `<keyId>:<secret>` | You, on [Get a free API key](https://builder.autessa.com/get-api-key) | `chat Triage` (and `dev`) on Autessa's models, when it was made by a company admin (you are one in the company you got at sign-up) |
| **API key** | `<keyId>:<secret>` | A company admin, in Settings → API keys, with permissions | `chat Triage` on Autessa's models, with the "Run agents locally" permission |
| **Deploy key** | `autessa_deploy:<keyId>:<secret>` | A company admin, in Settings → Deploy keys, one per tenant | `diff` ("Preview changes") and `deploy` ("Deploy") |

- `chat` and `dev` read `AUTESSA_API_KEY`. Without a key, use `--stub`.
- `diff` and `deploy` read the deploy key from the variable the stage names in `deployKeyEnv`: `AUTESSA_DEPLOY_KEY_DEV` and `AUTESSA_DEPLOY_KEY_PROD` here. Keys never go in files.
- A key is sent in the `Authorization` header exactly as it is, with no `Bearer` prefix.
- `test`, `build` and `dev --stub` need no key at all.

### Where the help desk's code runs

| Part | Runs | Defined in |
|---|---|---|
| Tables, row security | In Autessa (the tenant's AutessaDB) | `infra/schema.ts`, `infra/tables.ts` |
| Business tools | In Autessa, as AutessaScript | `infra/domains/*.ts`, `tools/<domain>/*.as`, `lib/*.as` |
| Table, email and mail tools | In Autessa, as built-in tool types | `infra/define.ts` |
| Triage | In Autessa, on Autessa's models | `infra/agent.ts` |
| Staff desk, customer portal | In the browser, hosted and published by Autessa | `apps/staff-desk/`, `apps/customer-portal/`, `infra/apps.ts` |
| Triggers, schedules | In Autessa | `infra/automation.ts` |
| The project itself | On your machine or in CI, when you run `npx autessa-cdk` | `autessa.config.ts`, `autessa.stages.yaml` |

Locally, `npx autessa-cdk dev`, `test` and `chat` run the same tools and apps against a fake Autessa on your machine (see [Local testing](#local-testing-and-the-local-runner)).

## The help desk in depth

This section explains every resource the project declares and why it is there. The project is [`autessa.config.ts`](autessa.config.ts):

```ts
export default function helpdesk(context: ProjectContext = {}): Project {
  const project = new Project({ name: 'helpdesk', description: 'A help desk: accounts with SLAs, routing, an audit trail, credits with approval, reports, a triage agent, a staff desk and a customer portal' });
  const portalSlug = project.variable('portalSlug', { description: 'The web address of the customer portal', default: 'quillfeather-support' });
  project.variable('firstAdminEmail', { description: 'The Autessa sign-in email of the person who sets the desk up. Only they can run the first-run setup.' });
  project.variable('autessaWebAddress', { description: 'Where people sign in to Autessa. The set-up guide links there to connect the support mailbox.', default: 'https://builder.autessa.com' });

  const data = tables(project);
  leafTools(project, ALL_TOOLS);
  nativeTools(project);
  const helpdeskTools = businessTools(project, process.cwd(), ALL_TOOLS, { /* firstAdminEmail, autessaWebAddress from the stage */ });
  automation(project, helpdeskTools, data.table);
  const triage = agent(project, helpdeskTools.get('search_articles')!);
  apps(project, { specs: ALL_TOOLS, tools: helpdeskTools, triage, customers: data.table.Customers, portalSlug: portalSlug.token });

  return project;
}
```

It exports a function, not a project, so the CDK runs it once per stage with that stage's `{ stage, tenant, variables }` (see [Stages, tenants and fanout](#stages-tenants-and-fanout)). Each call adds one group of resources; the sections below follow the same order.

### Tables

Fourteen tables, declared once in [`infra/schema.ts`](infra/schema.ts) (columns and comments) and built in [`infra/tables.ts`](infra/tables.ts) (the `Table` constructs and their row security). Each tenant table is named `helpdesk_` plus the logical id in snake case (`StaffMembers` becomes `helpdesk_staff_members`) and tagged `app:helpdesk`.

| Table | Why it exists | Main columns |
|---|---|---|
| `Settings` | Configuration admins change without a deploy, and the set-up guide's state | `setting_key` (indexed), `setting_value`, `description`, `public` (the portal may read it) |
| `Accounts` | The B2B customers. The tier picks the SLA targets and, through routing rules, the team | `name`, `tier` (`ENTERPRISE`, `BUSINESS`, `STANDARD`), `domain` (new emails from it are filed under the account), `credit_balance_cents` |
| `Customers` | People at those accounts, and the portal's sign-in table | `email` (unique index), `password_hash` (set by the portal sign-in, never shown), `display_name`, `account_id` |
| `Teams` | Groups of staff that tickets are routed to | `name`, `description`, `active` |
| `StaffMembers` | Who works the desk and in what role. Admins change it on the Team screen, with no deploy | `email` (their Autessa sign-in), `name`, `staff_role` (`AGENT`, `LEAD`, `ADMIN`, `AUTOMATION`), `team_id`, `active`, `last_assigned_at` |
| `SlaPolicies` | SLA targets by tier and priority, in minutes | `tier`, `priority`, `first_response_minutes`, `resolution_minutes` |
| `RoutingRules` | Which team gets a new ticket. The lowest `position` that matches wins; an `ANY` rule catches the rest | `position`, `match_field` (`TIER`, `CATEGORY`, `ANY`), `match_value`, `team_id`, `active` |
| `Macros` | Saved replies with variables such as `{{customer.first_name}}`, `{{account.name}}`, `{{ticket.id}}` | `title`, `body`, `active` |
| `Tickets` | The tickets | `customer_id`, `account_id`, `subject`, `category`, `status` (`NEW`, `OPEN`, `WAITING`, `SOLVED`), `priority` (`URGENT`, `HIGH`, `NORMAL`, `LOW`), `channel` (`PORTAL`, `STAFF`, `EMAIL`), `email_thread_id`, `email_reply_to_id`, `team_id`, `assignee_email`, SLA times, `sla_state` (`ON_TRACK`, `AT_RISK`, `BREACHED`) |
| `Messages` | The conversation on each ticket | `ticket_id`, `customer_id`, `visibility` (`PUBLIC` or `INTERNAL`), `author_kind` (`CUSTOMER` or `STAFF`), `body` (sensitive data removed before storing), `redacted_count`, `email_message_id` (so an email is never added twice) |
| `AuditEvents` | Every change to a ticket, a credit or the configuration, with who, what, before, after and when. **Append-only** (`appendOnly: true`): Autessa refuses changes and deletes | `ticket_id`, `entity`, `entity_id`, `action`, `actor_email`, `actor_role`, `summary`, `before_value`, `after_value`, `happened_at` |
| `CreditRequests` | Account credits. Above the approval threshold a credit waits for a team lead | `account_id`, `ticket_id`, `amount_cents`, `reason`, `status` (`PENDING`, `APPLIED`, `DECLINED`), `requested_by`, `decided_by`, `decision_note` |
| `CsatRatings` | One rating per solved ticket, from its customer | `ticket_id`, `customer_id`, `score` (1 to 5), `comment`, `rated_at` |
| `Articles` | Help articles for the portal's search and for Triage | `title`, `body`, `category`, `published` |

**Times are UTC text.** Every time column is `SHORT_TEXT` in the form `yyyy-MM-ddTHH:mm:ssZ`, with a column comment saying so, so times sort and compare as strings (`lib/dates.as`). The apps show them in the viewer's local time.

**A deploy creates tables, not rows.** The first rows come from the set-up guide (`set_up_help_desk`), from people using the desk, and locally from the sample data in `seed/data.ts`.

### Roles and row security

Row-level security decides which rows of each table a role sees or changes. Autessa enforces it on every read and write, so a tool that forgets a filter still can't show a customer another customer's ticket or an internal note. [`infra/tables.ts`](infra/tables.ts) declares two roles and a policy for each role on every table.

| Role | Tenant name | Who has it | Access |
|---|---|---|---|
| `Staff` | `helpdesk_staff` | Every company member (`assignments: [{ company: true }]`) | Reads and writes every row of every table, except `CsatRatings`, which is read-only (ratings are the customer's own words) |
| `Customer` | `helpdesk_customer` | People signed in to the customer portal | Only the rows below |

What a signed-in customer reaches. `$CURRENT_CUSTOMAPP_USER_ID` is the visitor's row id in `Customers`, filled in by Autessa; a caller can't supply it.

| Table | Operations | Rows | Hidden columns |
|---|---|---|---|
| `Customers` | Read | Their own row (`id` = `$CURRENT_CUSTOMAPP_USER_ID`) | `password_hash` |
| `Tickets` | Read, write | Their own tickets (`customer_id` = them) | `assignee_email`, `email_thread_id`, `email_reply_to_id` |
| `Messages` | Read, write | Their own, and only `PUBLIC` ones: an internal note never matches | `author_email`, `email_message_id` |
| `CsatRatings` | Read, write | Their own | |
| `Articles` | Read | `published` = true | |
| `Settings` | Read | `public` = true | |
| Every other table | Read | None (`id` = -1). A table with no policy for a role is open to that role, so these get a policy that matches nothing | |

**Staff roles inside the desk.** Row security can't look up a person's role in a table. So the `Staff` role lets every member read the desk's tables, and each tool checks the caller's `staff_role` and team in `StaffMembers` before it changes anything. The tool-level roles (`infra/define.ts`, `ROLES`):

| Role | Who | Can |
|---|---|---|
| `agent` | `StaffMembers.staff_role` = `AGENT` | Work their team's tickets: reply, add internal notes, change status and priority, take a ticket, issue credits |
| `lead` | `LEAD` | Everything an agent can, plus give tickets to anyone on the team, move tickets to another team, approve or decline credits, see reports |
| `admin` | `ADMIN` | Everything, on every team, plus SLA policies, routing rules, saved replies, teams, staff, settings, the portal's address and the support mailbox |
| `automation` | `AUTOMATION` | The help desk's schedules and triggers. They run as the deploying user, who must be on the desk as an Admin or an Automation staff member |
| `customer` | A portal visitor | Their own tickets: open, read the public conversation, reply, rate once solved |
| `member` | A company member not on the desk yet | Only the first-run setup tools, and only the stage's `firstAdminEmail` can go further |

Identity comes only from what Autessa vouches for (`lib/who.as`): `variables.get('appUserEmail')`, set by Autessa for a signed-in portal visitor, and `autessa.user.role({})` for a company member. No tool reads an email, a role or a team from its inputs, so a customer can't name another customer.

### Tools

The project declares 112 tools:

| Kind | How many | Defined in | Why |
|---|---|---|---|
| Business tools | 62 | `infra/domains/*.ts` (declarations), `tools/<domain>/*.as` (code) | One tool per business action. Apps, the agent, triggers and schedules call these and nothing else |
| Table tools | 36 | `leafTools` in `infra/define.ts` | `<Table>Query`, `<Table>Insert`, `<Table>Update`: built-in tool types `AUTESSADB_QUERY_TABLE`, `AUTESSADB_INSERT` and `AUTESSADB_UPDATE` on one table each. Only the operations some business tool declared are created |
| Email tool | 1 | `nativeTools` in `infra/define.ts` | `SendEmail` (`SEND_EMAIL`): used by `reply_to_customer` when no support mailbox is linked |
| Mail tools | 13 | `mailTools` in `infra/define.ts` | One per mailbox action: `GmailListUnread`, `GmailMarkAsRead`, `GmailMoveToLabel`, `GmailSendEmail`, `GmailCreateDraftReply`, `GmailSendDraft`, `OutlookListUnread`, `OutlookGetMessage`, `OutlookMarkAsRead`, `OutlookMoveToFolder`, `OutlookSendEmail`, `OutlookCreateDraftReply`, `OutlookSendDraft`. Each takes the mailbox's `connectorId` at run time, from the desk's settings, so linking a mailbox needs no deploy |

Table, email and mail tools are internal: each description starts with "Internal:", and only the business tools that declare them can reach them.

#### How a business tool is declared

Each business tool has one declaration (a `ToolSpec` in `infra/domains/<domain>.ts`) and one file (`tools/<domain>/<name>.as`). From `infra/domains/credits.ts`:

```ts
{
  name: 'approve_credit',
  description: 'Approve a pending credit, which applies it to the account. You can\'t approve a credit you asked for.',
  roles: LEADS,                                      // ['lead', 'admin']
  args: { creditId: req('integer', 'The credit request'), note: opt('string', 'A note for the requester') },
  returns: 'the applied credit and the account\'s new credit balance.',
  updates: ['CreditRequests', 'Accounts'],
  inserts: ['AuditEvents'],
  libs: ['audit'],
},
```

| `ToolSpec` field | Meaning |
|---|---|
| `name`, `domain` | The tool's name (snake_case, one business action) and its folder under `tools/` |
| `description`, `returns` | What it does and what it returns in `data`, in words. Agents and people read these |
| `roles` | Who may call it: `customer`, `agent`, `lead`, `admin`, `automation`, `member` (shorthands `STAFF`, `LEADS`, `ADMIN`, `CUSTOMER`, `AUTOMATION` in `infra/domains/_shared.ts`) |
| `args` | Typed inputs (`string`, `integer`, `boolean`), each required or optional. They become the tool's `inputSchema` |
| `reads`, `inserts`, `updates` | Exactly which tables it touches and how. Each becomes one table tool it may call |
| `libs` | Shared libraries from `lib/` (`core`, `dates`, `db` and `who` always come) |
| `calls` | Built-in tools it calls (such as `SendEmail` or `GmailListUnread`), as constants |
| `refs` | Other resources whose tenant id it needs, such as the `CustomerPortal` app |
| `constants` | Per-stage values baked into the tool, from a stage variable (for example `FIRST_ADMIN_EMAIL` from `firstAdminEmail`) |

`businessTools` builds each tool from its declaration:

1. A header with `TOOL` (name and roles), the `calls`, `refs` and `constants`, and `TABLES`: for each declared table, the `{{ref:...}}` of its table tools and its column types.
2. The shared libraries, in dependency order (`sla` needs `settings`; `tickets` needs `sla` and `settings`).
3. The tool's own file.
4. `shakeScript` keeps only the library code the tool can reach, and the result is written to `.build/tools/<domain>/<name>.as` (ignored by git).

The start of the built `approve_credit`:

```js
const TOOL = {"name":"approve_credit","roles":["lead","admin"]};
const CALLS = {};
const TABLES = {
  StaffMembers: { query: "{{ref:StaffMembersQuery}}", cols: {"email":"SHORT_TEXT", ...} },
  AuditEvents: { insert: "{{ref:AuditEventsInsert}}", cols: {...} },
  CreditRequests: { query: "{{ref:CreditRequestsQuery}}", update: "{{ref:CreditRequestsUpdate}}", cols: {...} },
  Accounts: { query: "{{ref:AccountsQuery}}", update: "{{ref:AccountsUpdate}}", cols: {...} },
};
```

Staff tools also get `StaffMembers` query (to find the caller's role) and customer tools get `Customers` query (to find the caller's own row). The build refuses three mistakes, so `test`, `build` and `deploy` all stop on them:

- an `updates` entry on an append-only table (`AuditEvents`);
- a tool that uses the `settings` library without `reads: ['Settings']`;
- a tool that uses the `audit` library without `inserts: ['AuditEvents']`.

Set `AUTESSA_SHAKE_DEBUG=<tool name>` (or `*`) and run `npx autessa-cdk build` to see what a tool kept whole, kept in part and removed.

#### How a business tool runs

Every tool's own file is one call to `main` (from `lib/core.as`). [`tools/credits/approve_credit.as`](tools/credits/approve_credit.as):

```js
// A team lead approves a pending credit, which applies it to the account. Nobody approves their own request.
main(function (who) {
  const credit = Db.get('CreditRequests', Input.int('creditId', { required: true, label: 'Credit' }), 'credit request');
  if (credit.status !== 'PENDING') fail('ALREADY_DECIDED', 'This credit was already ' + Labels.word(credit.status).toLowerCase() + '.');
  if (credit.requested_by === who.email) fail('OWN_REQUEST', 'You asked for this credit, so another team lead needs to approve it.');
  const note = Input.text('note', { max: 300, label: 'Note' });
  const account = Db.get('Accounts', credit.account_id, 'account');
  const now = Dates.now();
  Db.update('CreditRequests', credit.id, { status: 'APPLIED', decided_by: who.email, decided_at: now, decision_note: note });
  const before = account.credit_balance_cents || 0;
  Db.update('Accounts', account.id, { credit_balance_cents: before + credit.amount_cents });
  Audit.record(who, { /* ticketId, entity: 'CREDIT', action: 'credit_approved', summary, before, after */ });
  return { id: credit.id, status: 'APPLIED', creditBalanceCents: before + credit.amount_cents };
});
```

1. `main` finds the caller (`Who.need(TOOL.roles)`) and refuses anyone not in the tool's roles.
2. `Input.int`, `Input.text`, `Input.email` and `Input.bool` read inputs with `variables.get`, check them, and fail with a message that names the field the way the screen does.
3. `Db.*` (`lib/db.as`) calls the table tools named in `TABLES`, with `tools.invokeById`.
4. Every tool answers one envelope, described in its `outputSchema`:

| Field | When | Meaning |
|---|---|---|
| `ok` | Always | `true` or `false` |
| `data` | `ok: true` | What `returns` describes |
| `code` | `ok: false` | Why, such as `NOT_ALLOWED`, `NOT_FOUND`, `BAD_INPUT`, `MISSING_INPUT`, `SIGN_IN_NEEDED`, `OWN_REQUEST` |
| `message` | `ok: false` | A plain-language explanation, safe to show the person as it is |

#### The shared libraries

| File | What it holds |
|---|---|
| `lib/core.as` | `main`, `fail`, `Input.*` (input checks), labels |
| `lib/who.as` | Who is calling, from `appUserEmail` or the signed-in member, and their desk role |
| `lib/db.as` | Table reads and writes through the declared table tools |
| `lib/dates.as` | UTC time text, adding minutes, comparing |
| `lib/settings.as` | Every setting with its fallback, meaning, whether the portal may read it, and how a new value is checked |
| `lib/audit.as` | Adding an `AuditEvents` row |
| `lib/tickets.as` | Who may work which ticket, and how a ticket looks to the staff desk |
| `lib/sla.as` | SLA targets (from `SlaPolicies`, with fallbacks) and states |
| `lib/routing.as` | Picking the team and the assignee |
| `lib/redact.as` | Removing card numbers, SSNs and card security codes from customer text |
| `lib/macros.as` | Filling in saved-reply variables |
| `lib/reports.as` | Report periods, counts and percentages (never money) |
| `lib/setup.as` | The set-up guide's steps |
| `lib/portal.as` | The portal's address and custom domain |
| `lib/mail.as` | Sending through the support mailbox or `SendEmail`, and reading mailbox emails |

#### Every business tool, by domain

| Domain | Tools | Who may call them |
|---|---|---|
| `tickets` (10) | `create_ticket` (customers and staff), `list_tickets`, `get_ticket`, `list_ticket_activity`, `set_ticket_status`, `set_ticket_priority`, `assign_ticket`, `reply_to_customer`, `add_internal_note`; `move_ticket_to_team` | Staff; `move_ticket_to_team` team leads and admins |
| `portal` (5) | `get_portal_settings` (customers and staff), `my_tickets`, `get_my_ticket`, `reply_to_my_ticket`, `rate_my_ticket` | Customers |
| `help` (1) | `search_articles`: published articles only, so staff, Triage and customers see the same ones | Customers and staff |
| `routing` (3) | `route_new_ticket`, `reopen_on_customer_reply`, `refresh_sla_states` | Automation (and admins, to run one again by hand) |
| `accounts` (2) | `list_accounts`, `get_account` | Staff |
| `credits` (4) | `request_credit`; `list_pending_credits`, `approve_credit`, `decline_credit` | Staff; the last three team leads and admins |
| `config` (7) | `list_sla_policies`, `list_routing_rules` (staff); `update_sla_policy`, `create_routing_rule`, `update_routing_rule`, `list_settings`, `update_setting` | Admins, except the two lists |
| `macros` (4) | `list_macros`, `render_macro` (staff); `create_macro`, `update_macro` | Admins, except the first two |
| `team` (6) | `get_staff_profile`, `list_teams` (staff); `create_team`, `update_team`, `add_staff_member`, `update_staff_member` (the last admin can't be removed) | Admins, except the first two |
| `reports` (4) | `report_volume`, `report_sla_attainment`, `report_backlog`, `report_csat` | Team leads and admins |
| `setup` (5) | `set_up_help_desk`, `get_setup_status` (members and admins); `save_company_profile`, `set_setup_step`, `finish_setup` | See [The set-up guide](#the-set-up-guide) |
| `domains` (4) | `get_portal_address`, `add_portal_domain`, `check_portal_domain`, `remove_portal_domain` | Admins |
| `mailbox` (7) | `list_mailbox_accounts`, `link_support_mailbox`, `list_mailbox_folders`, `set_mailbox_folder`, `send_mailbox_test_email`, `unlink_support_mailbox`; `check_support_mailbox` | Admins; `check_support_mailbox` automation and admins |

Some rules worth knowing, each covered by a test file:

- **Credits** (`tests/credits.test.yaml`): at or under `credit_approval_threshold_cents` (fallback 10000, so 100.00) a credit applies at once; above it, it is `PENDING` until a team lead approves it. Nobody approves their own request (`OWN_REQUEST`).
- **SLA** (`lib/sla.as`, `tests/routing-sla.test.yaml`): due times are calendar minutes from when a ticket was opened, from `SlaPolicies` by tier and priority. A ticket is `AT_RISK` once `sla_at_risk_percent` (fallback 75) of its time has passed, and `BREACHED` once it is late. A priority change works the targets out again; solving stops the clock.
- **Routing** (`lib/routing.as`): the lowest-position active rule that matches the account's tier or the ticket's category picks the team, and the ticket goes to the active agent or team lead on that team who was given a ticket longest ago (`last_assigned_at`). Admins never get tickets this way.
- **Assignment**: agents can only take a ticket themselves; leads and admins can give it to anyone on its team.
- **Redaction** (`lib/redact.as`, `tests/redaction.test.yaml`): before customer text is stored, card numbers (13 to 19 digits that pass the Luhn check, so order and phone numbers stay) become `[card number removed]`, SSNs `[SSN removed]`, and a number after "CVV", "CVC" or "security code" `[removed]`. `redacted_count` records how many.
- **Email** (`tools/mailbox/check_support_mailbox.as`, `tests/mailbox.test.yaml`): each unread email becomes a ticket, or a reply on its ticket when the subject has its reference (`[QF-1006]`, from `ticket_reference_prefix`) or it is in the ticket's thread, and only when the sender is that ticket's customer or at the same account. Sensitive data is removed first, an email is never added twice, and internal notes are never emailed.

### Automation

[`infra/automation.ts`](infra/automation.ts) starts work on events and on a timer. Each step is a small business tool in `tools/routing/` or `tools/mailbox/`, run as the deploying user.

| Construct | Logical id | When | Runs |
|---|---|---|---|
| `Trigger` | `OnTicketCreated` | A row is added to `Tickets` (`ROW_INSERTED`) | `route_new_ticket` with `ticketId: '@@{id}'`: SLA due times, team, assignee |
| `Trigger` | `OnCustomerReply` | A row is added to `Messages` with `author_kind` = `CUSTOMER` | `reopen_on_customer_reply` with `messageId: '@@{id}'`: a waiting or solved ticket opens again |
| `ScheduledEvent` | `CheckSupportMailbox` | Every 3 minutes | `check_support_mailbox`: new emails become tickets or replies |
| `ScheduledEvent` | `RefreshSlaStates` | Every 5 minutes | `refresh_sla_states`: open tickets become On track, At risk or Breached; each new breach is audited |

`@@{id}` is filled with the new row's id when the trigger fires. Because triggers and schedules run as the deploying user, that person must be on the desk as an Admin or an Automation staff member (the set-up guide adds the first admin). Locally, `dev` and `test` don't fire schedules: the mailbox check runs from **Check for new emails now** (or a test), and triggers run right after the tool that wrote the row.

### The Triage agent

[`infra/agent.ts`](infra/agent.ts) declares one agent and its firewall policy.

```ts
const firewall = new FirewallPolicy(project, 'TriageFirewall', {
  name: 'Triage firewall',
  policy: {
    mode: 'MONITOR',
    injectionThreshold: 0.7,
    rules: [{
      id: 'block-injection', name: 'Block prompt injection', enabled: true, type: 'ACTION',
      phases: ['USER_INPUT', 'TOOL_RESULT'], match: 'ALL',
      conditions: [{ field: 'injection.score', op: 'gte', value: 0.7 }], action: 'BLOCK',
    }],
  },
});
return new Agent(project, 'Triage', {
  instructions: TRIAGE_INSTRUCTIONS,
  model: 'small',
  tools: [searchArticles],
  firewall,
});
```

- **What it does.** For a new ticket, it calls `search_articles` with the customer's problem in a few words, picks a priority (`URGENT`, `HIGH`, `NORMAL` or `LOW`, by the rules in its instructions), and writes a short reply from the articles it found, in the shape `Priority: ...` / `Reply:` / the reply. It never repeats card numbers, passwords or other sensitive values.
- **What it can't do.** Its only tool is `search_articles`, which returns published articles. It never changes a ticket or emails anyone: staff see the suggestion in the staff desk (`apps/staff-desk/src/triage.ts`) and send it themselves.
- **Model.** `small`, Autessa's small model.
- **The firewall.** The AI Application Firewall checks every turn: what the customer wrote, each tool call and result, and the reply. Its rule blocks a turn whose prompt-injection score is 0.7 or more, in what the customer wrote (`USER_INPUT`) and in tool results (`TOOL_RESULT`). **`TriageFirewall` starts in `MONITOR` mode**: the firewall records what it would stop without stopping anything, so a new tenant works straight away. Once you've looked at what it reports (in Autessa under the firewall's events), change `mode: 'MONITOR'` to `mode: 'ENFORCE'` in `infra/agent.ts` and deploy; from then on the rule blocks.
- **The deployed policy.** `build` writes it as `TriageFirewall.Triage` in the manifest's `firewallPolicies`, applied to the agent.
- **Tests.** `tests/triage.test.yaml` stubs the model's turns and runs `search_articles` for real; add `models: autessa` to a case to run it on Autessa's models (needs a key).

**Publish after a deploy.** A published agent keeps its own copy of each tool as it was when published. After a deploy that changes `search_articles` or Triage, `deploy` names Triage among the agents to publish again: publish it in Autessa.

### The apps

[`infra/apps.ts`](infra/apps.ts) declares two React apps (Vite) that share the same tables through the same tools. Autessa builds each from its source when it publishes it.

| | `StaffDesk` | `CustomerPortal` |
|---|---|---|
| Name in Autessa | Help desk | Quillfeather support |
| Folder | `apps/staff-desk/` | `apps/customer-portal/` |
| For | Your team | Your customers |
| Sign-in (`auth`) | `{ mode: 'COMPANY_MEMBERS' }`: only members of your Autessa company can open it | `{ mode: 'CUSTOM_AUTH', publicSlug: portalSlug, authTableName: 'helpdesk_customers', enabledProviders: ['PASSWORD'], sessionDurationHours: 12 }`: customers sign up and sign in with email and password on the portal's own page, against `Customers` |
| Acts as | Whoever is signed in, so it takes no grants. What each person may do is checked by each tool from their desk role | The signed-in customer, under the `Customer` role's row security |
| Tools | 55: every tool a staff role may call, except the `routing` domain | 7: `create_ticket`, `get_portal_settings`, `my_tickets`, `get_my_ticket`, `reply_to_my_ticket`, `rate_my_ticket`, `search_articles` |
| Agents | Triage | None |
| Grants | None | `{ tools: [the 7 tools] }`, applied on every deploy. No tables, agents, managers or mail tools |
| Screens | Queues (My tickets, My team, Unassigned, At risk, Breached), ticket detail, accounts, credits, reports, admin (SLA policies, routing rules, saved replies, team, settings), the set-up guide | Help-article search, open a ticket, my tickets, replies, ratings |

**App grants** are the tools, agents, managers and tables an app's visitors may reach. A `COMPANY_MEMBERS` app acts as each viewer, so it takes none. The portal's seven tool grants give signed-in customers new access, which is why `diff` marks them **WIDENS ACCESS** and the first deploy needs `--allow-widen`.

**Each app's `autessa.config.json`** is written by `infra/apps.ts` from the tools and agents it may call, as `{{ref:<logicalId>}}` entries (`"my_tickets": "{{ref:my_tickets}}"`). The deploy fills in the tenant's ids, and the app looks them up with `getAutessaResourceId('tools', name)`. The file changes only when a tool is added or removed.

**The portal reaches tables only through tools.** A public app never calls a table. Every build checks this in [`infra/boundary.ts`](infra/boundary.ts) (`assertPortalUsesToolsOnly`), so `test`, `build` and `deploy` all stop if it breaks:

- the portal's grants name tools and nothing else;
- each granted tool is a business tool for signed-in customers, never a table tool or a mail tool;
- the portal's own source (not the generated `src/autessa` kit) uses only `ToolService`, and nothing that matches `FORBIDDEN_IN_PORTAL` (`AutessaDbService`, a table id lookup, `fetch`, `XMLHttpRequest`, `axios`, or another service);
- its `autessa.config.json` lists no tables.

`tests/portal-boundary.test.mjs` (run by `npm test`) checks the same in the built manifest, the way a deploy sees it.

### Stages and variables

[`autessa.stages.yaml`](autessa.stages.yaml) names the two tenants this project deploys to:

```yaml
stages:
  - name: dev
    tenant: tn_your_dev_tenant
    deployKeyEnv: AUTESSA_DEPLOY_KEY_DEV
    variables:
      portalSlug: quillfeather-support-dev
      firstAdminEmail: you@your-company.example   # who may run the first-run setup in the staff desk

  - name: prod
    tenant: tn_your_prod_tenant
    deployKeyEnv: AUTESSA_DEPLOY_KEY_PROD
    variables:
      portalSlug: quillfeather-support
      firstAdminEmail: you@your-company.example
```

| Variable | Default | What it sets |
|---|---|---|
| `portalSlug` | `quillfeather-support` | The customer portal's `publicSlug`, part of its Autessa address. Dev uses `quillfeather-support-dev` so the two portals don't clash |
| `firstAdminEmail` | None (required) | The Autessa sign-in email of the one person who may run `set_up_help_desk` in a new tenant. Baked into the setup tools as `FIRST_ADMIN_EMAIL` |
| `autessaWebAddress` | `https://builder.autessa.com` | Where people sign in to Autessa; the set-up guide's **Connect in Autessa** link goes there |

The tenant ids are placeholders that contain "your" and "tenant", so the CDK refuses both stages until you put your own ids in. A command with a missing required variable (`firstAdminEmail`) stops before anything is sent.

### The set-up guide

A deploy creates tables, not rows, so a new tenant starts empty. The `setup` tools turn it into a working desk:

1. `set_up_help_desk`: run once by `firstAdminEmail` from the staff desk's **Set up the help desk**. It adds them as an admin, a Support team, the default SLA policies, a catch-all routing rule and the default settings. It does nothing once anyone is on the desk.
2. `get_setup_status`: where the guide stands; for someone not on the desk yet, only whether they may start it.
3. `save_company_profile`: names, logo, brand color, time zone, business hours and the ticket reference letters.
4. `set_setup_step`: marks the team step done, skips the portal address or support email, or reopens a step.
5. `finish_setup`: the company profile must be saved first; the other steps can be done later from **Settings**.

The guide's state is data in `Settings` (the `setup_*`, `portal_domain*` and `mailbox_*` keys). Only the guide's tools change those, after Autessa confirms them; the generic Settings screen doesn't list them.

- **The portal's own address** (`domains` tools): `add_portal_domain` attaches an address such as `support.example.com` to the portal app through `autessa.app.domains.*` and returns the DNS records to create at your DNS provider. `check_portal_domain` asks Autessa to look for them. The app's tenant id comes from the deploy as `{{ref:CustomerPortal}}`. Changing a portal's address needs Admin access to the portal app in Autessa (the deploying admin has it).
- **The support mailbox** (`mailbox` tools): a mailbox connection is the owner's own Google or Microsoft sign-in, so neither a deploy nor a tool can create one. The guide opens Autessa's connector page, then lists the connections the admin can see (a colleague's must be shared with the company), and `link_support_mailbox` saves the chosen one's id in `Settings`.

### Sample data and local stand-ins

`npx autessa-cdk dev` loads [`autessa.dev.ts`](autessa.dev.ts), which seeds the local tables from [`seed/data.ts`](seed/data.ts):

| Data | What |
|---|---|
| Accounts | 5 across 3 tiers: Pinecrest Dental Group and Northwind Legal (Enterprise), Tidewater Cycles (Business), Harbor Street Bakery and Maplewood Tutoring (Standard) |
| Customers | 6 people at those accounts |
| Teams | Enterprise desk, Billing, General support |
| Staff | Maya Chen and Leo Martins (team leads), Sam Rivera, Priya Shah and Jordan Blake (agents), Alex Kim (admin), and the automation user `owner@example.test` |
| Tickets | 12 (#1001 to #1012), in every status and SLA state, with their conversations and audit trails |
| Also | SLA policies for every tier and priority, 3 routing rules, saved replies, settings, help articles, credits and 3 ratings |

The sign-in bar lists these people. Platform services are stand-ins: [`seed/platform-stubs.ts`](seed/platform-stubs.ts) plays Autessa's custom-domain service (an address is verified after two checks) and the mailbox connectors (a Gmail and an Outlook account, with unread emails), and [`seed/triage-stub.ts`](seed/triage-stub.ts) answers for Triage from the published articles when there is no key or with `--stub`. `HELPDESK_EMPTY_TENANT=1` starts with no rows at all, as a tenant right after its first deploy.

### Tests

`tests/*.test.yaml` run with `npx autessa-cdk test` against a fake Autessa: no account and no network. 138 cases:

| File | Cases | What it covers |
|---|---|---|
| `tickets.test.yaml` | 22 | Queues, team limits, status, priority, assignment, replies, notes |
| `mailbox.test.yaml` | 21 | Linking a mailbox, emails into tickets, replies in threads, sending |
| `admin-audit.test.yaml` | 15 | Settings, saved replies, teams and staff; role denials; the append-only audit trail |
| `portal.test.yaml` | 15 | A customer sees only their own tickets and never an internal note |
| `routing-sla.test.yaml` | 14 | Routing rules, SLA due times and states, triggers, the schedule |
| `onboarding.test.yaml` | 12 | The set-up guide from an empty tenant |
| `credits.test.yaml` | 11 | The approval threshold, leads approve, nobody approves their own |
| `portal-domain.test.yaml` | 11 | The portal's own address, admins only |
| `reports.test.yaml` | 6 | Volume, SLA attainment, backlog, CSAT |
| `redaction.test.yaml` | 5 | Card numbers, SSNs and security codes removed before storage |
| `setup.test.yaml` | 3 | First-run setup and who may run it |
| `triage.test.yaml` | 3 | The agent's tool call and reply, and the article search it relies on |

A case from `tests/credits.test.yaml`:

```yaml
  - name: an agent can't approve a credit
    as: { role: Staff, user: { email: priya@quillfeather.example } }
    run: approve_credit
    inputs: { creditId: 3001 }
    expect:
      response: { ok: false, code: NOT_ALLOWED, message: You do not have access to this action. }
      changes: { CreditRequests: { updated: 0 }, Accounts: { updated: 0 } }
```

`npm test` runs these, then `autessa-cdk build`, then `node --test tests/portal-boundary.test.mjs`.

## Feature tour

Sign in from the bar at the top of each app as the person named below.

| Try this | As | Where |
|---|---|---|
| Queues: My tickets, My team, Unassigned, At risk, Breached, with counts | Sam Rivera (agent) | Staff desk sidebar |
| A two-pane ticket: the conversation with internal notes in amber, the activity timeline, and status, priority, assignee, team and SLA on the right | Maya Chen (team lead) | Open #1001 |
| Insert a saved reply: `{{customer.first_name}}` and the other variables are filled in | Any staff member | The reply box on a ticket |
| Raise a priority and watch the SLA due times change; the timeline records it | Any staff member | A ticket's properties |
| Reassign within the team or move to another team (leads); agents can only take a ticket | Maya, then Sam | A ticket's properties |
| Issue a credit: under the threshold it applies at once, over it waits for a lead | Jordan Blake (agent) | #1008, Issue credit |
| Approve or decline a pending credit; you can't approve your own | Leo Martins (team lead) | Credits awaiting approval |
| An account's tier, people, tickets, SLA attainment and credits | Any staff member | Accounts |
| Volume, SLA attainment, backlog and CSAT, as counts and percentages | A team lead or the admin | Reports |
| Edit SLA policies, routing rules, saved replies, teams and staff, and settings | Alex Kim (admin) | Admin |
| Open a ticket with a card number in it: it is removed before it is stored | Any customer | Portal, Open a ticket |
| Reply on a waiting ticket: it opens again | Ana Ortiz | Portal, My tickets |
| Rate a solved ticket from 1 to 5 | Chloe Nguyen | Portal, ticket #1012 |
| The set-up guide: give the portal its own address, watch it go from waiting for DNS to verified, link the support mailbox and send a test email | Alex Kim (admin) | Opens by itself; later Settings > Set-up guide |
| Turn emails into tickets: a new email opens a ticket (a card number in it is removed), a reply with [QF-1006] in its subject joins Ana's ticket and opens it again | Alex Kim | Set-up guide, Support email, **Check for new emails now** |
| Reply on an email ticket: it goes from the support mailbox, in the customer's own thread; an internal note sends nothing | Any staff member | A ticket opened by email |
| The portal in your brand: support team name, logo, brand color, business hours and the support email address | Any customer | Portal, home |
| The whole first run, from an empty tenant | You, the first admin | `HELPDESK_EMPTY_TENANT=1 npx autessa-cdk dev` |

## What's inside

```
autessa.config.ts          the project: tables, tools, automation, the agent and the apps
autessa.stages.yaml        where it deploys: your tenants, the first admin and the deploy key for each
autessa.dev.ts             sample data and sign-ins for `dev`
infra/index.ts             exports the pieces autessa.config.ts calls
infra/schema.ts            every table's columns, with comments; which tables are append-only; tenant table names
infra/tables.ts            the tables, the Staff and Customer roles, and row security
infra/define.ts            how a tool is declared (ToolSpec): roles, typed inputs, the tables it touches; builds each tool
                           from that, and declares the table tools, SendEmail and the Gmail and Outlook tools
infra/catalog.ts           ALL_TOOLS: every business tool, from the domain files
infra/domains/_shared.ts   role shorthands (STAFF, LEADS, ADMIN, CUSTOMER, AUTOMATION) and input helpers
infra/domains/*.ts         the tools, one file per domain (tickets, portal, help, routing, accounts, credits, config,
                           macros, team, reports, setup, domains, mailbox)
infra/automation.ts        two table triggers (route new tickets, reopen on a customer reply), the three-minute
                           mailbox check and the five-minute SLA schedule
infra/agent.ts             the Triage agent and its firewall policy (starts in monitor mode)
infra/apps.ts              the two apps, the portal's grants, and each app's autessa.config.json
infra/boundary.ts          the rule that the public portal reaches tables only through tools, checked on every build
lib/*.as                   shared AutessaScript: who is calling, table access, SLA, routing, audit, redaction, settings
tools/<domain>/*.as        one small file per tool
apps/staff-desk/           React (Vite): queues, ticket detail, accounts, credits, reports, admin, the set-up guide
apps/customer-portal/      React (Vite): help-article search, open a ticket, my tickets, replies, ratings
seed/data.ts               the sample accounts, people, tickets, settings and articles
seed/platform-stubs.ts     stand-ins for Autessa's domain and mailbox services, for `dev`
seed/triage-stub.ts        a stand-in for the Triage agent's model, for `dev` and `chat --stub`
tests/*.test.yaml          the offline tests, including the security ones
tests/portal-boundary.test.mjs   the portal is granted tools only, and its source makes no table calls (npm test)
.github/workflows/deploy.yml     preview on pull requests, deploy on merge to main
package.json               the scripts below, and @autessa/cdk, @autessa/agents, @autessa/core, typescript
tsconfig.json              type-checks autessa.config.ts, autessa.dev.ts, infra/ and seed/ (npm run typecheck)
```

Not in git (`.gitignore`): `node_modules/`, `.autessa/` (the built manifest and files), `.build/` (the built tools), `.env`, `.env.test`, and each app's `dist/`, `node_modules/` and generated `src/autessa/`.

| npm script | Runs |
|---|---|
| `npm run dev` | `autessa-cdk dev` |
| `npm test` | `autessa-cdk test && autessa-cdk build && node --test tests/portal-boundary.test.mjs` |
| `npm run check` | `autessa-cdk test --before-deploy` |
| `npm run build` | `autessa-cdk build` |
| `npm run typecheck` | `tsc --noEmit -p tsconfig.json` |
| `npm run diff` | `autessa-cdk diff --stage dev` |
| `npm run deploy` | `autessa-cdk deploy --stage dev` |

**Roles.** Staff are members of your Autessa company who are listed in the StaffMembers table; their role there decides what each tool lets them do. Customers sign up and sign in on the portal's own sign-in page, against the Customers table.

| Role | Can |
|---|---|
| Agent | Work their team's tickets: reply, add internal notes, change status and priority, take a ticket, issue credits |
| Team lead | Everything an agent can, plus give tickets to anyone on the team, move tickets to another team, approve or decline credits, see reports |
| Admin | Everything, on every team, plus SLA policies, routing rules, saved replies, teams, staff and settings |
| Customer | Their own tickets: open, read the public conversation, reply, rate once solved |

Schedules and triggers run as the deploying user, who must be on the desk as an Admin (or an Automation staff member).

## The Autessa CDK in depth

The Autessa CDK (Cloud Development Kit) manages all your Autessa resources as code, across as many tenants as you run.

You describe your tables, AutessaScript tools, agents, React apps, phone numbers and permissions in TypeScript (or Python, Java, or a YAML file). You test them on your own machine with no account, preview every change against a real tenant, and deploy to one tenant or many. The CDK ships in every SDK: `@autessa/cdk` (TypeScript, `npm install @autessa/cdk`), `autessa-cdk` (Python, `pip install autessa-cdk`) and `com.autessa:autessa-cdk` with a Maven plugin and a Gradle plugin (Java). All three read the same project files, the same test files and the same `autessa.stages.yaml`, and return the same exit codes. This chapter uses TypeScript, as this sample does.

### Why it exists

Without it, every environment is built by hand in the Autessa web app: click the same tables, tools and agents together in dev, then again in production, then again for each customer. Hand-built tenants drift apart, nobody can review a change before it ships, and nobody can say what production looks like. The CDK fixes that:

- **One source of truth.** The repo says what each tenant holds. A pull request shows exactly what will change.
- **Safe by default.** A deploy stops before any change that widens access, costs money, takes over an existing resource or deletes data, until you say so with a flag.
- **Repeatable.** Resources are matched by a stable logical id, so running a deploy again is safe, and a rollback returns to an earlier deployment.
- **Many tenants.** One project deploys to dev and prod, or to a whole group of customer tenants ("fanout").
- **Tested offline.** A local runner runs your tools, apps and agents against a fake Autessa on your machine.

### What it manages

Every resource (a "construct") takes the project, a **logical id** and its settings: `new Table(project, 'Tickets', {...})`. The logical id is how deploys match things up: keep it stable. Renaming one means deleting the old resource and creating a new one. All of these are exported by `@autessa/cdk`:

| Construct | What it is | Main settings | In this sample |
|---|---|---|---|
| `Project` | The project | `name`, `description`; `project.variable(name, { description, default })` | `helpdesk` |
| `Table` | An AutessaDB table | `name`, `columns` (name, type such as `SHORT_TEXT`, `LONG_TEXT`, `INTEGER`, `BOOLEAN`, `SINGLE_SELECT`; nullable, default, indexed, masked, sensitive, options, comment), `indexes`, `rowLevelSecurity`, `knowledgeBase`, `vectorize`, `appendOnly`, `tags` | 14 |
| `Type` | A shared AutessaScript type, kept in the company's script library | `source: 'types/x.as'` or inline `script`, `name`, `description` | |
| `Tool` | An AutessaScript tool from a `.as` file, or a built-in tool type | `source`, `inputSchema` (its properties become the tool's arguments), `outputSchema`, `secrets`, `authGate`; `tool: { toolConfig, tags }` for a built-in type | 112 |
| `Agent` | An AI agent | `instructions`, `model` (`small`, `large` or a model catalog slug), `tools`, `firewall` (a `FirewallPolicy` or its settings), `memory`, knowledge `table`, `mcpServer`; `agent: {...}` passes any other setting and wins over the shorthand | `Triage` |
| `Manager` | Routes work between agents | `agents` | |
| `Trigger` | Starts work when a row is inserted, updated or deleted | `table`, `type` (`ROW_INSERTED`, `ROW_UPDATED`, `ROW_DELETED`), `condition`, `action` (`{ tool }`, `{ agent }`, `{ manager }` or `{ updateDb }`, with `config`) | 2 |
| `ScheduledEvent`, `Webhook` | Start work on a timer, or on an incoming HTTP call | `target`, `config` | 2 schedules |
| `McpServer` | An outside MCP server agents can use | `url`, `authType`, `authSecret` | |
| `App` | A React app, hosted and published by Autessa | `dir`, `entry`, `outDir` (a static site built locally), `customDomain`, `auth` (`COMPANY_MEMBERS`, `PUBLIC`, `CUSTOM_AUTH` or `TOKEN`), `grants` (the tools, agents, managers and tables its visitors may reach); `tools`, `agents`, `tables` only order the deploy | 2 |
| `PhoneNumber` | A company phone number and where its calls go | an existing `number` (E.164) or a `requirement` (country, area code, capabilities); `routing` to an agent or your own websocket agent; `voice`; `greeting` | |
| `FirewallPolicy` | Firewall settings for the agents that name it | `name`, `policy` (mode, fail mode, sections, rules; for example `injectionThreshold` plus a `BLOCK` rule on `injection.score`) | `TriageFirewall` |
| `Role`, row-level security | Which table rows people see. A role's `permissions` are `<table>_READ` or `<table>_WRITE` (or `TABLE_READ` for every table); a table's `rowLevelSecurity` names the roles a policy applies to | `name`, `description`, `assignments`, `permissions` | `Staff`, `Customer` |
| `Grant` | Access to a resource | principal: a company role, a team (group), a member email, or `{ company: true }`; level `VIEW`, `USE`, `EDIT`, `ADMIN` (`READ`, `WRITE`, `PUBLISH` for tables and apps) | |
| `ApiKeyScope` | Which resources an existing API key can reach | the key's `name`, resources and levels | |
| `AppKey` | A scoped key a deploy makes and seals in a Secret; nobody sees the value | `secretName`, `allowedHosts`, `boundTools`, `scopes`, `rateLimitPerMinute`, `rateLimitPerDay`, `rotation` | |
| `SecretRef` | An existing Autessa Secret, by name only | `name`, `description`. Deploy checks it exists; it never creates one or reads a value | |

A `Role` is not a company role, so it can't be a grant's principal. Two more pieces of the platform the CDK covers:

- **Caller checks (`authGate`).** A tool with an `APP_RECORD` gate runs only after the caller keys in what you ask for (for example a six-digit PIN). Your verifier tool checks it and answers `{ verified, subject }`; `subject` always fills the argument you name, so the agent can't open anyone else's record, and the digits stay out of transcripts.
- **References (`{{ref:<logicalId>}}`).** A tool's source or an app's files can't hold an id you don't know yet. Write `{{ref:CreditRequestsQuery}}` and the deploy fills in the tenant's id once everything exists, so tools can even call each other in a circle. A reference can name a table, tool, agent, manager, schedule, webhook, MCP server or app. Secrets are referenced as `{{secret:<name>}}`. This sample uses references in every built tool's `TABLES` and `CALLS`, in the `domains` tools (`{{ref:CustomerPortal}}`) and in both apps' `autessa.config.json`.

### Project layout

```
autessa.config.ts                  the resources (or autessa.yaml)
autessa.stages.yaml                the tenants you deploy to, their key variables and values
tools/*.as  types/*.as             AutessaScript sources
apps/<name>/                       React apps
tests/**/*.test.yaml               offline tests (same format in every language)
autessa.dev.ts (or autessa.dev.yaml)   sample data and sign-ins for `dev`
.env.test                          secret values for local tests only (keep out of git)
.autessa/                          build output (add to .gitignore)
```

This sample adds `infra/`, `lib/`, `seed/` and `.build/` (built tools) of its own; the CDK only needs `autessa.config.ts` to export the project. Any language can describe the project in `autessa.yaml` instead (the Manifest v2 shape); `pull` writes one for you.

`build` writes **Manifest v2**, the format the deploy API takes (its schema is at `GET /clients/deploy/schema`): resources, a top-level `apps` list, `permissions`, `firewallPolicies`, `variables` and content-hashed files in `.autessa/files/`. A manifest over 4 MB is uploaded as a file and sent by its hash. Anything the build leaves out (such as a `FirewallPolicy` no agent uses) is listed as a warning. Run `npx autessa-cdk build` and open `.autessa/manifest.json` to see exactly what this sample deploys.

### Stages, tenants and fanout

```yaml
stages:
  - name: dev
    tenant: <tenant id>
    deployKeyEnv: AUTESSA_DEPLOY_KEY_DEV
    variables: { portalSlug: "quillfeather-support-dev", firstAdminEmail: "you@your-company.example" }
  - name: prod
    tenant: <tenant id>
    deployKeyEnv: AUTESSA_DEPLOY_KEY_PROD
    variables: { portalSlug: "quillfeather-support", firstAdminEmail: "you@your-company.example" }
    permissions: { drift: report }      # report (default) or reset
    allowPhonePurchase: false           # true lets deploy buy a number (still needs --allow-purchase)
    limits: { maxTools: N }             # only if Autessa raised your company's tool limit to N
fanout:                                 # the same project, many tenants
  - name: customers
    tenants: [<tenant id>, <tenant id>]
    deployKeyEnv: AUTESSA_DEPLOY_KEY_FANOUT_{TENANT}
```

- A **stage** is one named target: a tenant, the environment variable that holds its deploy key, and its variable values. `--stage` takes a stage name.
- A **fanout** group deploys the same project to every tenant in the list: one help desk per customer company, for example. `--fanout <group>` runs a command against all of them; add `--tenant <id>` for one. Each tenant needs its own key in the variable its `deployKeyEnv` names (default `AUTESSA_DEPLOY_KEY_<TENANT>`, the tenant id in capitals with `-` as `_`). A fanout deploy stops at the first tenant that fails.
- **The key decides the tenant.** Autessa doesn't tell the CDK which tenant a key belongs to. So before sending anything, the CDK refuses a stage with a placeholder tenant (`<tenant id>`, or an id containing `your`, `tenant`, `company` or `example`, like this sample's `tn_your_dev_tenant`) and a key that is also the key of another tenant in the file. A stage with `deployKeyEnv` never falls back to `AUTESSA_DEPLOY_KEY`; only a stage without one reads it.
- **Variables.** Placeholders are written `{{name}}`. The manifest keeps them; `diff` and `deploy` send the stage's values and the server fills them in. A placeholder with no value stops the command before anything is sent.
- **Settings that differ by tenant beyond strings.** Export a function instead of a project; it runs once per target and gets `{ stage, tenant, variables }`. This sample does: `helpdesk(context)` reads `context.variables` to bake `firstAdminEmail` and `autessaWebAddress` into the setup tools.
- **Permission drift.** `permissions: { drift: report | reset }` is sent with every preview and deploy (as `permissionDrift`, `REPORT` or `RESET`). `report` is the default. `diff` lists access changed by hand since the last deploy next to the planned changes.
- **Tool limits.** The offline checks refuse more than 500 resources or 200 tools unless `limits.maxTools` says Autessa raised your limit. This sample has 112 tools.

### The command lifecycle

Run every command as `npx autessa-cdk <command>` from the project folder (`-C <dir>` for another one).

| Command | What it does |
|---|---|
| `init agent <name>` | Writes a working agent project into `./<name>`: one agent, one tool, a firewall policy, a `dev` stage, a test file and a README. Never overwrites a file |
| `test` | Runs `tests/*.test.yaml` against a local fake Autessa: no account, no network. `--only <text>` picks cases |
| `test --before-deploy` | Builds, then checks offline for what a deploy would refuse (exit 7 on a problem) |
| `chat <Agent>` | Talks to a project agent here: Autessa answers each turn as it would for the deployed agent; the tools run locally. `--stub` needs no key; `--message <text>` sends one message and exits; `--as-user <email>` sets the signed-in app user. `--stage <name>` chats with it in that stage's tenant instead |
| `dev` | Serves the project's apps locally (from port 5400 up) against the fake, with sample data and a sign-in picker. `--port`, `--apps a,b`, `--stub` |
| `build` | Writes `.autessa/manifest.json` and `.autessa/files/`, checked against the Manifest v2 schema. Offline |
| `diff --stage X` | A server-side preview: creates, updates, deletes, permission changes and drift, with markers (below) |
| `deploy --stage X` | Runs the offline checks, uploads only files Autessa doesn't have, previews, applies and waits. `--prune` also deletes resources removed from the project. Then names the agents to publish again |
| `rollback --stage X [--to <id>]` | Goes back to the previous deployment, or the one you name |
| `deployments --stage X` | Lists recent deployments |
| `pull --stage X [--resources a,b]` | Exports a tenant into `autessa.yaml` plus tool sources and app files. `--resources` takes logical ids or kinds, and what they depend on comes too |
| `adopt-app <app> --stage X` | Brings an app built in the web app under a repo (see below) |

Common flags: `--json` (machine-readable output), `--fail-on-widen`, `--skip-build` (don't run `npm run build` in app folders), `--skip-checks`, `--base-url`. The TypeScript `deploy` never asks for confirmation; it accepts `--yes` so the same command works with the Python CDK, which asks unless you pass `--yes`. Each deploy and rollback is recorded on the tenant's Deployments page with its source: `CLI`, `GITHUB_ACTION` (with the repo, ref, commit, actor and run link) or `API`.

The full lifecycle for this sample:

1. **Install.** `npm ci` (Node 20 or later).
2. **Run it locally.** `npx autessa-cdk dev`, then open http://localhost:5400/ and http://localhost:5401/.
3. **Test.** `npx autessa-cdk test` (or `npm test`, which also builds and checks the portal boundary).
4. **Chat.** `npx autessa-cdk chat Triage --stub`, or with `AUTESSA_API_KEY` on Autessa's models.
5. **Prepare the stage.** Put your tenant id and `firstAdminEmail` in `autessa.stages.yaml`, and set `AUTESSA_DEPLOY_KEY_DEV`.
6. **Check.** `npx autessa-cdk test --before-deploy --stage dev`.
7. **Preview.** `npx autessa-cdk diff --stage dev`.
8. **Deploy.** `npx autessa-cdk deploy --stage dev --allow-widen`. Publish Triage again when `deploy` names it.
9. **Set up.** Open the staff desk as `firstAdminEmail` and run the set-up guide.
10. **Deploy to prod.** Set `AUTESSA_DEPLOY_KEY_PROD`, then `diff --stage prod` and `deploy --stage prod --allow-widen`.
11. **Many tenants.** Add a `fanout` group to `autessa.stages.yaml` with each customer tenant and its key variable, then `npx autessa-cdk diff --fanout <group>` and `npx autessa-cdk deploy --fanout <group> --allow-widen`. Each tenant gets its own help desk; each first admin runs its set-up guide.
12. **Change and repeat.** Edit, test, open a pull request (CI posts the diff), merge (CI deploys). Roll back with `npx autessa-cdk rollback --stage <name>`.

### Reading a diff

```
Stage dev (tenant tn_dev)
  + create  tables  Faq
  + create  tools   LookupOrder
  + create  agents  SupportAgent
  + create  grant   Faq
      permission ROLE:Developer: none -> EDIT  WIDENS ACCESS

Summary: 4 to create, 0 to update, 0 to delete, 1 permission change (1 widens access)
```

For this sample, the first diff of a tenant lists every table, tool, schedule, the agent and both apps as `+ create`, and a `grants of app CustomerPortal: <before> -> <after>` line marked **WIDENS ACCESS**.

| Marker | Meaning | Deploy stops unless | Exit code |
|---|---|---|---|
| **WIDENS ACCESS** | A permission, grant, app grant or app key gives anyone more access | `--allow-widen` | 3 |
| **WILL PURCHASE** | The change costs money (today: buying a phone number) | `--allow-purchase`, and the stage sets `allowPhonePurchase: true` | 4 |
| **ADOPT** | A table, tool, agent or app is already in the tenant under a project name; the project's version will replace it and the stage owns it from then on | `--adopt` | 5 |
| **DELETES DATA** | A column the project dropped will be deleted with its data | `--allow-destructive` | 6 |

Other exit codes: 0 OK; 1 a request failed or a deployment ended `FAILED`; 2 usage (bad flags or project files); 7 the offline checks found a problem. When several refusals apply, the lowest code wins. `diff --fail-on-widen` exits 3, which fails a pull-request check.

`diff` also shows `edited in the tenant` for a resource changed by hand since the last deploy (the deploy replaces those edits), names columns the project never declared (left alone), and stops on a change Autessa can't make in place (a new column type, masking an existing column) with what to do instead. A column you add is added; a select option you add is added.

### Deploy keys

A company admin creates one deploy key per tenant in Settings → Deploy keys, or with the Autessa CLI:

```bash
autessa deploy-keys create --name "CI main" --scopes DEPLOY_DIFF,DEPLOY_APPLY --stageName production
autessa deploy-keys list
autessa deploy-keys rotate --keyId <keyId>
autessa deploy-keys revoke --keyId <keyId>
```

| Permission in Settings | CLI scope | Allows |
|---|---|---|
| Preview changes | `DEPLOY_DIFF` | `diff` |
| Deploy | `DEPLOY_APPLY` | `deploy` |
| Download | `DEPLOY_PULL` | `pull` |
| Roll back | `DEPLOY_ROLLBACK` | `rollback` |
| Run agents locally | `MODEL_TURN` | `chat` on Autessa's models |
| Chat with agents from your machine | `HARNESS_CHAT` | `chat --stage` |

Deploy keys look like `autessa_deploy:<keyId>:<secret>` and are sent as they are. `create` and `rotate` print the secret once: save it straight into your CI's secret store. Scripts, agents and apps can't run these commands. Give pull-request jobs a "Preview changes" key only. An `AppKey` deploy needs a key whose owner is a company admin.

### Local testing and the local runner

`test`, `dev` and `chat` run your tools in a local runner against a fake Autessa, in Node.

| Your code uses | Locally |
|---|---|
| Tables | In memory, built from your `Table` definitions: column types, required columns, select options, append-only, masked columns, row security |
| `tools.invokeById`, `tools.invokeAll` | Calls between project tools through `{{ref:...}}` |
| Table triggers | A tool trigger runs right after the tool that wrote the row |
| `secrets.*` | Values from `.env.test`, by the `SecretRef` name |
| `llm`, `agents`, `api.*`, SMS, email, `autessa.*` | Stubs you define; every call is recorded; an unanswered call fails |
| `Date`, `Math.random`, `waitUtils.sleep` | A fake clock you set and move |
| `bank.*`, `payments.*` | A fake bank from the test's `bank` block |

This sample's tables, row security, triggers and table tools all run in the fake; `seed/platform-stubs.ts` answers the `autessa.*` domain and mailbox calls in `dev`, and each test stubs what it needs. Production rules apply locally: scripts are synchronous, with no filesystem, network, `fetch`, timers or `require`; a script time limit (60 seconds by default); private addresses blocked; undeclared tables, tools and secrets fail as in a tenant.

A test case names a tool or agent (`run:`), its `inputs`, who runs it (`as:` a role, a user, `{ anonymous: true }` or `{ system: true }`), `seed` rows, `stubs`, and `expect` (`response`, `rows`, `calls`, `changes`, `logs`, `error`). A file can set a `clock` and shared `seed`. Matchers: `$contains`, `$matches`, `$any`, `$absent`, `$gte`, `$lte`. An unknown key is an error, so typos can't pass. Tests can also be written in code with a harness (`createHarness`, `Harness.load`, `Harness.of`).

`test --before-deploy` (and every `deploy`) checks offline for: bad `{{ref:...}}` and `{{secret:...}}`, undeclared tables, tools and secrets, scripts that don't parse, `tools.invoke` (the helper is `tools.invokeById`), `seedData` (a deploy refuses it), indexes on missing columns, more than 500 resources or 200 tools (unless `limits.maxTools`), missing required variables, and permissions, apps or gates that name something missing.

**What local testing can't prove:** the tenant's script engine, speed and real limits, real model behavior (agents are stubbed in `test` unless a case sets `models: autessa`), outside services, SQL joins, aggregates and vector search, grants and API key scopes, schedules firing on their own. Run it in a tenant before you rely on it; run `diff` too.

### Agents in code and chat

```bash
npx autessa-cdk init agent order-helper
cd order-helper
npx autessa-cdk test                      # offline: the model is stubbed
npx autessa-cdk chat OrderHelper          # Autessa answers as it would the deployed agent; tools run here
npx autessa-cdk diff --stage dev
npx autessa-cdk deploy --stage dev
```

`chat` sends each turn to Autessa with the agent's settings exactly as the project defines them; the answer uses the same instructions, model and firewall as the deployed agent, and only the tool calls run locally (each is printed). The loop ends at a reply with no tool calls, or at the agent's `maxIterations` (default 30). Agents that search a knowledge table, use an MCP server or call built-in tools such as email run only in a tenant: use `chat --stage <name>`, which creates one agent named `local-harness-agent` in that tenant and deploys nothing. In this sample, `npx autessa-cdk chat Triage` runs `search_articles` on your machine against the dev seed's articles.

**Published agents keep their tools.** A published agent keeps its own copy of each tool as it was when published. So after a successful deploy, `deploy` names every agent to publish again in Autessa (`agentsToRepublish` in code and in `--json`).

### Keep tools small

AutessaScript can't import, so a project that shares code (a `lib/` folder of helpers) builds each tool by joining a header, the library files and the tool's own file. Joined whole, every tool carries every helper, and a change to any helper changes every tool, so every deploy updates every tool and every agent that uses them. `shakeScript` keeps only the code each tool can reach:

```ts
import { readFileSync, writeFileSync } from 'node:fs';
import { shakeScript, type ShakePart } from '@autessa/cdk';

const parts: ShakePart[] = [
  { text: header, root: true },
  ...libs.map((l) => ({ text: readFileSync(`lib/${l}.as`, 'utf8'), root: false, key: `lib/${l}.as` })),
  { text: readFileSync(`tools/${name}.as`, 'utf8'), root: true },
];
const { script } = shakeScript(parts, { name });
writeFileSync(`.build/tools/${name}.as`, script);
```

This is what `composeSource` in `infra/define.ts` does for every business tool. It needs the `typescript` package in the project (this sample has it). A part that can't be shaken ships whole with a warning, and `deploy` and `test --before-deploy` refuse it, so nothing ships unshaken by accident. Share code as libraries rather than tool-to-tool calls: each call to another tool is a separate round trip and counts against the limit on calls one run can make.

### Bring an existing app under a repo

`npx autessa-cdk adopt-app "Customer Portal" --stage prod --tenant <tenant id>` writes `autessa.yaml` with the app and everything it uses (under the logical ids the tenant already knows), the tool sources and app files, `autessa.stages.yaml`, a `.github/workflows/deploy.yml` with split keys, `package.json`, `.gitignore` and a README, then checks it offline. It only reads from the tenant and never overwrites a file. The first deploy needs `--adopt`. It publishes the app's draft, may lose binary files in the export, leaves visitor grants as they are, and from then on web-app edits are overwritten by each deploy.

### CI

**The GitHub Action.** `Autessa-Inc/autessa-deploy-action@v0` runs the same engine as `npx autessa-cdk`. With `command: diff` it posts a pull-request comment per stage with the markers; with `command: deploy` it deploys the listed `stages` (or `fanout` groups) in order and stops at the first failure. Inputs mirror the flags: `stages`, `fanout`, `deploy-key`, `working-directory`, `prune`, `allow-widen`, `allow-purchase`, `adopt`, `allow-destructive`, `fail-on-widen`, `skip-build`, `comment-on-pr`, `base-url`. Outputs: `summary`, `changes`, `widens`, `purchases`, `deployment-ids`, `passed`, `reason`, `exit-code`.

**Split the keys.** Pull-request jobs get "Preview changes" keys as repository secrets (`AUTESSA_PREVIEW_KEY_DEV`, `AUTESSA_PREVIEW_KEY_PROD`), because a pull-request job runs the branch's code. Deploy keys live as environment secrets in GitHub environments (`dev`, `production`) that only push jobs on `main` name, with `concurrency` so two deploys to one stage never race.

This sample's [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) does exactly that:

| Job | When | Key | Runs |
|---|---|---|---|
| `preview` | Every pull request | `AUTESSA_PREVIEW_KEY_DEV` and `_PROD` (repository secrets), passed in as `AUTESSA_DEPLOY_KEY_DEV` and `_PROD` | `command: diff`, `stages: dev,prod` |
| `deploy-dev` | Push to `main` | `AUTESSA_DEPLOY_KEY_DEV` in the `dev` environment | `command: deploy`, `stages: dev` |
| `deploy-prod` | After `deploy-dev` | `AUTESSA_DEPLOY_KEY_PROD` in the `production` environment | `command: deploy`, `stages: prod` |

Each job first checks that its key is set; until it is, the job says so and skips the rest.

**Widening access from CI.** Neither deploy job sets `allow-widen`, so a deploy whose diff shows **WIDENS ACCESS** (the first deploy of the portal's grants, or a later change that grants more) stops with exit code 3. Either deploy that change once from your machine with `--allow-widen`, or, after reviewing the pull request's diff, let the job apply it:

```yaml
      - if: steps.key.outputs.set == 'true'
        uses: Autessa-Inc/autessa-deploy-action@v0
        with:
          command: deploy
          stages: dev
          allow-widen: 'true'
```

**Python projects** aren't run by the action: run `autessa-cdk diff --stage dev --fail-on-widen` on pull requests and `autessa-cdk deploy --stage dev --yes` on merge. **Maven and Gradle** projects can use the action or run the plugin directly: `./mvnw -B autessa-cdk:diff -Dautessa.stage=dev -Dautessa.failOnWiden=true`, then `./mvnw -B autessa-cdk:deploy -Dautessa.stage=dev` (Gradle: `autessaDiff`, `autessaDeploy` with `-P`).

### Use it from code

```ts
import { diff, deploy, renderDiffMarkdown } from '@autessa/cdk';

const previews = await diff({ projectDir: '.', stage: 'dev' });
console.log(renderDiffMarkdown(previews[0].target.label, previews[0].target.tenant, previews[0].preview));
```

`@autessa/cdk` also exports `build`, `runTests`, `beforeDeploy`, `startDev`, `openChat`, `createHarness`, `shakeScript` and the constructs.

## What this sample shows about building on Autessa

- **Many small tools, one per business action.** 62 business tools such as `assign_ticket`, `approve_credit`, `add_portal_domain` and `check_support_mailbox`, each in its own file (`tools/<domain>/`) and declared by domain (`infra/domains/*.ts`) with typed inputs and an output schema, plus the 50 built-in tools they call (36 table tools, `SendEmail` and 13 Gmail and Outlook tools): 112 tools in all. No tool takes an "action" argument and switches on it. Shared logic lives once in `lib/*.as` and is joined into the tools that ask for it, shaken so each tool carries only the library code it can reach (`shakeScript` in `infra/define.ts`). That keeps tools about a third smaller and means a library change redeploys only the tools that use what changed.
- **Least privilege per tool.** Each declaration lists exactly which tables it reads, adds to and updates, and who may call it. A tool gets a small table tool for each declared operation and nothing else, so a tool that didn't declare a table can't reach it. The build refuses a tool that uses the audit library without declaring the audit table, or that declares an update on an append-only table (`infra/define.ts`).
- **Row security on every table.** `infra/tables.ts`: a customer reads only their own row, their own tickets, the public messages on them and their own ratings; tables they must never read get a policy that matches no rows. Internal notes are kept out twice: the portal tools ask only for public messages, and row security never shows a customer an internal one (`tests/portal.test.yaml`).
- **The public portal goes through tools only.** It never calls a table: every read and write goes through a tool that checks whose record it is, so the tool is an intelligent proxy in front of the tables. Its grants are exactly the customer tools (`infra/apps.ts`), with no tables, agents or mail tools. Every build checks this (`infra/boundary.ts`): the grants hold only customer tools, the portal's source uses only `ToolService`, and its `autessa.config.json` lists no tables; `tests/portal-boundary.test.mjs` checks the same in the built manifest. Every tool takes the caller's identity from what Autessa gives it, never from its inputs (`lib/who.as`), so a customer can't name another customer (`tests/portal.test.yaml`).
- **Configuration is data.** SLA targets, routing rules, saved replies, teams, staff roles, the credit approval threshold, the SLA warning point, CSAT wording, the company profile and business hours are rows that admins change in the staff desk, with no deploy. So is the set-up guide's own state: which steps are done, the portal's address and which mailbox is linked. Those are changed only by the guide's tools, after Autessa confirms them, never through the generic settings editor. Code holds only fallbacks (`lib/settings.as`, `lib/sla.as`, `lib/setup.as`).
- **Platform services through small, admin-only tools.** The portal's custom domain (`autessa.app.domains.*`, with the portal app's id from the deploy as `{{ref:CustomerPortal}}`) and the support mailbox (Gmail and Outlook native tools, one per action) each sit behind tools that only admins can call, record every change in the audit trail, and answer in plain words (`infra/domains/domains.ts`, `infra/domains/mailbox.ts`, `tests/portal-domain.test.yaml`, `tests/mailbox.test.yaml`).
- **Email in, email out, safely.** A reply joins a ticket only when its sender is that ticket's customer or at the same account, so quoting someone else's [QF-1003] opens a new ticket instead. Sensitive data is removed before an email is stored, an email is never added twice, and internal notes are never emailed (`tools/mailbox/check_support_mailbox.as`).
- **One set of tables for both apps.** The staff desk and the portal read and write the same tables through the same tools; nothing is copied between them.
- **UTC timestamps.** Times are stored as `yyyy-MM-ddTHH:mm:ssZ` text with a column comment saying so (`infra/schema.ts`, `lib/dates.as`), and shown in local time only in the apps.
- **An append-only audit trail.** `AuditEvents` is `appendOnly`: every tool that changes a ticket, a credit or the configuration adds a row with who, what, before, after and when, and the ticket's activity timeline is built from it (`lib/audit.as`, `tests/admin-audit.test.yaml`).
- **Schedules and triggers for time and events.** SLA states move to At risk and Breached on a five-minute schedule; new tickets are routed and customer replies reopen tickets by table triggers, as the desk rather than as the customer (`infra/automation.ts`, `tests/routing-sla.test.yaml`).
- **Approval for sensitive actions.** Credits above the threshold wait for a team lead, who can't approve their own request (`tools/credits/`, `tests/credits.test.yaml`).
- **The firewall on the agent.** Triage has a firewall policy on every turn, and it can only search published articles; it never changes a ticket or sends anything (`infra/agent.ts`). The policy starts in monitor mode, so it records what it would block; switch it to `ENFORCE` once you've reviewed what it reports.
- **Sensitive data removed before storage.** Card numbers (Luhn-checked), SSNs and card security codes are removed from customer text before it is stored (`lib/redact.as`, `tests/redaction.test.yaml`).
- **Apps people can use without training.** Full width, a plain sidebar, every table column sortable, drill-down with a back link instead of tabs, one job per screen, separate create and edit forms, plain-language errors, never raw JSON, and reports that count tickets rather than money.
- **Offline tests for every tool, security included.** Role denials, other-team and other-account access refused, internal notes hidden from customers, audit rows only ever added, approval required above the threshold, redaction applied before storage (`tests/`).

**Where the CDK draws the line, and how this sample works with it.**

- *Approvals.* The CDK has no construct for "a team lead approves this". Autessa's approval requests are an agent-tools API, and `PUSH_APPROVE` gates confirm the caller themselves. So a credit over the threshold is a pending row that a lead approves or declines with a tool.
- *Redacting text before storage.* Masked columns hide a value when it is read, but the value is still stored, and the firewall's redaction applies to agent turns. Neither covers text a customer types into a tool, so `lib/redact.as` removes card numbers and similar data before the insert. The Triage agent keeps its firewall on as well.
- *Staff roles.* Row security can't look up a person's role in a table, so it lets every staff member read the desk's tables, and each tool checks the caller's role and team in StaffMembers before it changes anything. Admins change roles on the Team screen, with no deploy.
- *Calendar time.* SLA targets count calendar minutes from when a ticket was opened. The set-up guide stores business hours and a time zone, and the portal shows them, but SLA timers don't pause outside them or while waiting on the customer, to keep the sample small.
- *Custom domains.* A deploy can attach a fixed `customDomain`, but DNS lives at the customer's own provider, so the guide adds the address at run time and shows the records to create; Autessa verifies them. Changing a portal's address needs Admin access to the portal app in Autessa (the deploying admin has it).
- *Mailboxes.* A mailbox connection is the owner's own Google or Microsoft sign-in, so neither a deploy nor a tool can create one. The guide opens Autessa's connector page, then lists the connections the admin can see (a colleague's must be shared with the company) and saves the chosen one's id in Settings. The Gmail and Outlook tools take that `connectorId` at run time instead of a fixed one, so changing the mailbox needs no deploy.
- *Replying in the thread.* Gmail's and Outlook's draft-reply tools keep the customer's own subject line, so a reply in an email thread can't add [QF-1042] to it; the reference goes on the reply's last line, and later emails find their ticket by thread first. Replies on tickets that didn't come by email go out as new emails with the reference in the subject. Outlook's unread list has only a preview, so each Outlook email is read in full before it is stored.
- *Schedules locally.* `dev` and `test` don't fire schedules, so the mailbox check runs from **Check for new emails now** (or a test); in a tenant it runs every three minutes.

## Other languages

The Autessa CDK also comes for Python and Java, with the same commands: see [the Autessa CDK in every language](#the-autessa-cdk-in-every-language).

## Troubleshooting

| What you see | Why, and what to do |
|---|---|
| `diff` or `deploy` refuses the stage before sending anything | The tenant is still a placeholder (`tn_your_dev_tenant`), or the same key is in two stages' variables. Put your tenant id in `autessa.stages.yaml` and give each tenant its own key |
| A missing variable error | `firstAdminEmail` has no default. Set it in the stage's `variables` |
| `deploy` exits 3 | A change widens access (the portal's grants on a first deploy). Review the diff, then pass `--allow-widen` (in CI, `allow-widen: 'true'`) |
| `deploy` exits 5 | A table, tool, agent or app with a project name is already in the tenant. Review the diff, then pass `--adopt` |
| `deploy` exits 6 | A column you removed from `infra/schema.ts` would be deleted with its data. Put it back, or pass `--allow-destructive` |
| `test --before-deploy` exits 7 | The offline checks found a problem; the output names it |
| The build stops with "declares an update on AuditEvents" or "must declare reads: ['Settings']" | A tool declaration breaks a rule in `infra/define.ts`. Fix the declaration's `reads`, `inserts` or `updates` |
| The build stops with "The customer portal must reach the tables only through tools" | The portal's grants or source break `infra/boundary.ts`. Call a customer tool through `ToolService` instead |
| Triage still runs an old tool after a deploy | Publish the agent again in Autessa; `deploy` names the agents to publish |
| The firewall reports prompt injection but nothing is blocked | `TriageFirewall` is in `MONITOR` mode. Set `mode: 'ENFORCE'` in `infra/agent.ts` and deploy |
| A deployed tool says "You are not on the help desk team yet" | The caller isn't in `StaffMembers`. The first admin runs **Set up the help desk**; admins add others on the Team screen |
| Triggers or schedules fail in the tenant | They run as the deploying user, who must be on the desk as an Admin or Automation staff member |
| `chat Triage` fails without a key | Set `AUTESSA_API_KEY` (a developer key made by a company admin, or an API key with "Run agents locally"), or add `--stub` |

## Glossary

| Term | Meaning |
|---|---|
| **ADOPT** | A diff marker: a resource already exists in the tenant under a project name, and the deploy will take it over. `deploy` needs `--adopt` (exit code 5 without it). |
| **Agent** | An AI agent in Autessa: instructions, a model, tools and a firewall policy. Here, `Triage`. |
| **AI Application Firewall** | Autessa's firewall for AI agents. It checks what the user says, tool calls, tool results and replies, and can allow, flag or block. |
| **Append-only table** | A table whose rows can be added but never changed or removed (`appendOnly: true`). Here, `AuditEvents`. |
| **API key** | A key a company admin creates in Settings → API keys, with chosen permissions. Format `<keyId>:<secret>`. |
| **App** | A React app hosted by Autessa, with its own sign-in mode and grants. Here, `StaffDesk` and `CustomerPortal`. |
| **App grants** | The tools, agents, managers and tables an app's visitors may reach. |
| **AutessaDB** | Autessa's database: tables with typed columns and row security. |
| **AutessaScript** | The language of Autessa tools (`.as` files): modern JavaScript run synchronously in a sandbox, with helpers such as `variables`, `response`, `tools` and `autessa`. |
| **CDK** | The Autessa Cloud Development Kit: manages all your Autessa resources as code, across as many tenants as you run. |
| **Company** | An organization in Autessa. You get one when you sign up. Its space is a tenant. |
| **Company admin** | A member who can create API keys and deploy keys. |
| **Construct** | One resource declared in a CDK project (`Table`, `Tool`, `Agent`...), identified by a logical id. |
| **`COMPANY_MEMBERS`, `CUSTOM_AUTH`** | App sign-in modes: only company members, or the app's own sign-in page against a table. |
| **DELETES DATA** | A diff marker: a dropped column will be deleted with its data. `deploy` needs `--allow-destructive` (exit code 6 without it). |
| **Deploy key** | A key for the CDK only, one per tenant, created by a company admin in Settings → Deploy keys. Format `autessa_deploy:<keyId>:<secret>`. |
| **Developer key** | Your own key from "Get a free API key". Format `<keyId>:<secret>`. |
| **Diff** | The CDK's server-side preview of what a deploy would create, update and delete, with access changes and markers. |
| **Drift** | Access changed by hand in a tenant since the last deploy. `diff` reports it. |
| **Enforce, monitor** | Firewall policy modes. In `ENFORCE`, verdicts take effect; in `MONITOR`, the firewall only records what it would do. |
| **Fanout** | A group of tenants that one project deploys to in turn. |
| **Leaf tool, table tool** | In this sample, a built-in tool that queries, inserts or updates one table (`TicketsQuery`), called only by the business tools that declare it. |
| **Logical id** | The stable name of a construct in a CDK project. Deploys match resources by it; renaming means delete and create. |
| **Manifest v2** | The JSON file `build` writes (`.autessa/manifest.json`) and the deploy API takes. |
| **Reference (`{{ref:...}}`)** | A placeholder for a resource's tenant id, filled in by the deploy. |
| **Row-level security** | Table rules that decide which rows each role sees or changes. |
| **SLA** | Service level agreement: here, the time by which a ticket needs its first reply and its resolution, by account tier and priority. |
| **Stage** | A named deploy target in `autessa.stages.yaml`: a tenant, the variable holding its deploy key, and its variable values. |
| **Tenant** | One company's space in Autessa, holding its tables, tools, agents, apps, keys and settings. |
| **Trigger, scheduled event** | Work started when a table row is added, changed or removed, or on a timer. |
| **Variable** | A value that differs per stage, written `{{name}}` in the project and filled in by the deploy. |
| **WIDENS ACCESS** | A diff marker: the change gives someone more access. `deploy` needs `--allow-widen` (exit code 3 without it). |
| **WILL PURCHASE** | A diff marker: the change costs money (buying a phone number). `deploy` needs `--allow-purchase` and the stage's `allowPhonePurchase: true` (exit code 4 without it). |

## Autessa open source

Every Autessa SDK and integration connects to the Autessa platform with an Autessa API key ([get a free developer key](https://builder.autessa.com/get-api-key)). Browse them all, each with its own docs site, at [autessa-inc.github.io](https://autessa-inc.github.io/).

| Repo | What it is | Install |
|---|---|---|
| [autessa-python](https://autessa-inc.github.io/autessa-python/) ([GitHub](https://github.com/Autessa-Inc/autessa-python)) | Python SDK: firewall, redaction, retrieval, messaging, phone, evals, approvals, Agent Cards, agents, synthetic data | `pip install autessa-sdk` |
| [autessa-java](https://autessa-inc.github.io/autessa-java/) ([GitHub](https://github.com/Autessa-Inc/autessa-java)) | Java SDK, with a Spring Boot starter for Spring AI | `com.autessa:autessa-sdk` (BOM `com.autessa:autessa-bom`) |
| [autessa-js](https://autessa-inc.github.io/autessa-js/) ([GitHub](https://github.com/Autessa-Inc/autessa-js)) | TypeScript and JavaScript SDK | `npm install @autessa/sdk` |
| Autessa CDK | Your Autessa tenant as code (tables, tools, agents, apps, phone numbers, permissions) in Python, TypeScript and Java | See [the Autessa CDK in every language](#the-autessa-cdk-in-every-language) |
| [autessa-cdk-sample](https://autessa-inc.github.io/autessa-cdk-sample/) ([GitHub](https://github.com/Autessa-Inc/autessa-cdk-sample)) | A complete help desk built with the CDK, as a template | `git clone https://github.com/Autessa-Inc/autessa-cdk-sample` |
| [langchain-autessa](https://autessa-inc.github.io/langchain-autessa/) ([GitHub](https://github.com/Autessa-Inc/langchain-autessa)) | LangChain and LangGraph, in Python and TypeScript | `pip install langchain-autessa`, `npm install @autessa/langchain` |
| [autessa-ai-sdk](https://autessa-inc.github.io/autessa-ai-sdk/) ([GitHub](https://github.com/Autessa-Inc/autessa-ai-sdk)) | Vercel AI SDK middleware and tools | `npm install @autessa/ai-sdk` |
| [pipecat-autessa](https://autessa-inc.github.io/pipecat-autessa/) ([GitHub](https://github.com/Autessa-Inc/pipecat-autessa)) | Pipecat voice agents | `pip install pipecat-autessa-firewall` (also `-redact`, `-phone`, `-evals`, `-cards`) |
| [livekit-plugins-autessa](https://autessa-inc.github.io/livekit-plugins-autessa/) ([GitHub](https://github.com/Autessa-Inc/livekit-plugins-autessa)) | LiveKit Agents voice agents | `pip install livekit-plugins-autessa` |
| [autessa-litellm-guardrail](https://autessa-inc.github.io/autessa-litellm-guardrail/) ([GitHub](https://github.com/Autessa-Inc/autessa-litellm-guardrail)) | Guardrail service for the LiteLLM proxy | `pip install autessa-litellm-guardrail`, or the Docker image |
| [autessa-mcp](https://autessa-inc.github.io/autessa-mcp/) ([GitHub](https://github.com/Autessa-Inc/autessa-mcp)) | An MCP server with your Autessa tools, and a firewall proxy for any MCP server | `npx -y @autessa/mcp-tools`, `npx -y @autessa/mcp-firewall` |
| [autessa-deploy-action](https://autessa-inc.github.io/autessa-deploy-action/) ([GitHub](https://github.com/Autessa-Inc/autessa-deploy-action)) | GitHub Action: CDK diff on every pull request, deploy on merge | `uses: Autessa-Inc/autessa-deploy-action@v0` |
| [autessa-eval-action](https://autessa-inc.github.io/autessa-eval-action/) ([GitHub](https://github.com/Autessa-Inc/autessa-eval-action)) | GitHub Action: attack tests and grading on every pull request | `uses: Autessa-Inc/autessa-eval-action@v0` |
| [autessa-examples](https://autessa-inc.github.io/autessa-examples/) ([GitHub](https://github.com/Autessa-Inc/autessa-examples)) | Runnable examples in Python, Java and TypeScript | `git clone https://github.com/Autessa-Inc/autessa-examples` |

### The Autessa CDK in every language

| Language | Install | Preview, then deploy |
|---|---|---|
| Python | `pip install autessa-cdk` | `autessa-cdk diff --stage dev`, then `autessa-cdk deploy --stage dev` |
| TypeScript | `npm install @autessa/cdk` | `npx autessa-cdk diff --stage dev`, then `npx autessa-cdk deploy --stage dev` |
| Java (Maven) | `com.autessa:autessa-cdk` and the plugin `com.autessa:autessa-cdk-maven-plugin` | `mvn autessa-cdk:diff -Dautessa.stage=dev`, then `mvn autessa-cdk:deploy -Dautessa.stage=dev` |
| Java (Gradle) | `id("com.autessa.cdk") version "0.1.0"` and `com.autessa:autessa-cdk` | `gradle autessaDiff -Pautessa.stage=dev`, then `gradle autessaDeploy -Pautessa.stage=dev` |

Docs per language: [Python](https://github.com/Autessa-Inc/autessa-python/tree/main/packages/autessa-cdk), [TypeScript](https://github.com/Autessa-Inc/autessa-js/tree/main/packages/cdk), [Java](https://github.com/Autessa-Inc/autessa-java/tree/main/autessa-cdk). A complete project to start from: [autessa-cdk-sample](https://github.com/Autessa-Inc/autessa-cdk-sample). In CI: [autessa-deploy-action](https://github.com/Autessa-Inc/autessa-deploy-action) for TypeScript and Java projects; for Python, run `autessa-cdk diff --stage dev`, then `autessa-cdk deploy --stage dev --yes` in your workflow (`--yes` because CI has no terminal to confirm the deploy in).

## License

Apache-2.0.
