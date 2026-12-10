# autessa-cdk-sample

A complete, enterprise-style help desk built with the Autessa CDK, for Quillfeather, a fictional B2B software company. Customers open tickets in a portal; agents, team leads and admins work them in a staff desk with SLAs, routing, an audit trail, approvals and reports; a Triage agent suggests a priority and a reply. Run it on your laptop with no account, then deploy it to your own Autessa tenant.

> Early release (0.x) of the Autessa CDK. Click "Use this template" to start your own copy.

**Docs:** https://docs.autessa.com | **Get an API key:** https://builder.autessa.com/get-api-key | See your credits and limits in [Usage & limits](https://builder.autessa.com/company/usage).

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

`diff` shows what would be created. The customer portal's grants let signed-in customers run seven tools, which `diff` marks **WIDENS ACCESS**, so the first deploy needs `--allow-widen`. Review the diff first.

**5. Set it up in the staff desk.** A deploy creates tables, not rows. Open the staff desk as `firstAdminEmail` and choose **Set up the help desk**: it adds you as an admin with a Support team, the default SLA policies, a catch-all routing rule and the default settings, then the set-up guide walks you through:

1. **Your company**: names, logo, brand color, time zone and business hours. The portal shows them.
2. **Team**: add the people who answer tickets, with their role and team.
3. **Customer portal address**: enter an address such as `support.yourcompany.com`; the guide shows the exact DNS records to create (with copy buttons), and **Check** tells you when it is verified.
4. **Support email**: choose Gmail or Outlook, **Connect in Autessa** (it opens Autessa's connector page in a new tab, where you sign in to the mailbox), pick it, and send a test email. From then on, new emails to it become tickets every three minutes, replies join their ticket, and your team's replies go out from that address.
5. **Review and finish.**

Any step but the first can be skipped. Until set-up is finished, admins land in the guide when they open the desk ("Finish later" hides it for the session); afterwards each step opens again from **Settings**. If your people sign in to Autessa somewhere other than https://builder.autessa.com, set the stage variable `autessaWebAddress` so **Connect in Autessa** opens the right page.

**6. Optional: deploy from GitHub**

`.github/workflows/deploy.yml` previews every pull request and deploys on merge to `main` (`dev`, then `prod`). Pull requests only get preview keys; the deploy keys live in GitHub environments. The comments at the top of the file list the secrets to add.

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
infra/schema.ts            every table's columns, with comments
infra/tables.ts            the tables and their row security
infra/define.ts            how a tool is declared: roles, typed inputs, the tables it touches; builds each tool from that
infra/domains/*.ts         the tools, one file per domain (tickets, portal, routing, accounts, credits, config, macros, team, reports, help, setup, domains, mailbox)
infra/automation.ts        two table triggers (route new tickets, reopen on a customer reply), the three-minute mailbox check and the five-minute SLA schedule
infra/agent.ts             the Triage agent, with the firewall on
infra/apps.ts              the two apps, the portal's grants, and each app's autessa.config.json
infra/boundary.ts          the rule that the public portal reaches tables only through tools, checked on every build
lib/*.as                   shared AutessaScript: who is calling, table access, SLA, routing, audit, redaction, settings
tools/<domain>/*.as        one small file per tool
apps/staff-desk/           React: queues, ticket detail, accounts, credits, reports, admin
apps/customer-portal/      React: help-article search, open a ticket, my tickets, replies, ratings
autessa.dev.ts, seed/      sample data and sign-ins for `dev`, and stand-ins for Autessa's domain and mailbox services
tests/*.test.yaml          the offline tests, including the security ones
tests/portal-boundary.test.mjs   the portal is granted tools only, and its source makes no table calls (npm test)
autessa.stages.yaml        where it deploys: your tenants, the first admin and the deploy key for each
```

**Roles.** Staff are members of your Autessa company who are listed in the StaffMembers table; their role there decides what each tool lets them do. Customers sign up and sign in on the portal's own sign-in page, against the Customers table.

| Role | Can |
|---|---|
| Agent | Work their team's tickets: reply, add internal notes, change status and priority, take a ticket, issue credits |
| Team lead | Everything an agent can, plus give tickets to anyone on the team, move tickets to another team, approve or decline credits, see reports |
| Admin | Everything, on every team, plus SLA policies, routing rules, saved replies, teams, staff and settings |
| Customer | Their own tickets: open, read the public conversation, reply, rate once solved |

Schedules and triggers run as the deploying user, who must be on the desk as an Admin (or an Automation staff member).

## What this sample shows about building on Autessa

- **Many small tools, one per business action.** 62 tools such as `assign_ticket`, `approve_credit`, `add_portal_domain` and `check_support_mailbox`, each in its own file (`tools/<domain>/`) and declared by domain (`infra/domains/*.ts`) with typed inputs and an output schema. No tool takes an "action" argument and switches on it. Shared logic lives once in `lib/*.as` and is joined into the tools that ask for it, shaken so each tool carries only the library code it can reach (`shakeScript` in `infra/define.ts`). That keeps tools about a third smaller and means a library change redeploys only the tools that use what changed.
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
- **The firewall on the agent.** Triage has a firewall policy on every turn, and it can only search published articles; it never changes a ticket or sends anything (`infra/agent.ts`).
- **Sensitive data removed before storage.** Card numbers (Luhn-checked), SSNs and card security codes are removed from customer text before it is stored (`lib/redact.as`, `tests/redaction.test.yaml`).
- **Apps people can use without training.** Full width, a plain sidebar, every table column sortable, drill-down with a back link instead of tabs, one job per screen, separate create and edit forms, plain-language errors, never raw JSON, and reports that count tickets rather than money.
- **Offline tests for every tool, security included.** Role denials, other-team and other-account access refused, internal notes hidden from customers, audit rows only ever added, approval required above the threshold, redaction applied before storage (`tests/`).

**Where the CDK draws the line, and how this sample works with it.**

- *Approvals.* The CDK has no construct for "a team lead approves this". Autessa's approval requests are an agent-tools API, and `PUSH_APPROVE` gates confirm the caller themselves. So a credit over the threshold is a pending row that a lead approves or declines with a tool.
- *Redacting text before storage.* Masked columns hide a value when it is read, but the value is still stored, and the firewall's redaction applies to agent turns. Neither covers text a customer types into a tool, so `lib/redact.as` removes card numbers and similar data before the insert. The Triage agent keeps its firewall on as well.
- *Staff roles.* Row security can't look up a person's role in a table, so it lets every staff member read the desk's tables, and each tool checks the caller's role and team in StaffMembers before it changes anything. Admins change roles on the Team screen, with no deploy.
- *Calendar time.* SLA targets count calendar minutes from when a ticket was opened. The set-up guide stores business hours and a time zone, and the portal shows them, but SLA timers don't pause outside them or while waiting on the customer yet, to keep the sample small.
- *Custom domains.* A deploy can attach a fixed `customDomain`, but DNS lives at the customer's own provider, so the guide adds the address at run time and shows the records to create; Autessa verifies them. Changing a portal's address needs Admin access to the portal app in Autessa (the deploying admin has it).
- *Mailboxes.* A mailbox connection is the owner's own Google or Microsoft sign-in, so neither a deploy nor a tool can create one. The guide opens Autessa's connector page, then lists the connections the admin can see (a colleague's must be shared with the company) and saves the chosen one's id in Settings. The Gmail and Outlook tools take that `connectorId` at run time instead of a fixed one, so changing the mailbox needs no deploy.
- *Replying in the thread.* Gmail's and Outlook's draft-reply tools keep the customer's own subject line, so a reply in an email thread can't add [QF-1042] to it; the reference goes on the reply's last line, and later emails find their ticket by thread first. Replies on tickets that didn't come by email go out as new emails with the reference in the subject. Outlook's unread list has only a preview, so each Outlook email is read in full before it is stored.
- *Schedules locally.* `dev` and `test` don't fire schedules, so the mailbox check runs from **Check for new emails now** (or a test); in a tenant it runs every three minutes.

## Installing @autessa/cdk before release

`@autessa/cdk` isn't on npm yet, so `package.json` installs it from packed builds in `vendor/` (the same approach as the autessa-examples repo). To refresh them from an `autessa-js` checkout next to this folder, run `npm run vendor`. After release, replace the `file:vendor/...` entries with `^0.1.0`, delete `overrides` and `vendor/`, and run `npm install`.

## Other languages

The Autessa CDK also comes for Python and Java, with the same commands: see https://docs.autessa.com.

## License

Apache-2.0.
