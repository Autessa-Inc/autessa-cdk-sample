// Stand-ins for the Autessa services the set-up guide uses, for `npx autessa-cdk dev` only (tests stub them per case).
// They keep a little state, so the whole guide works on your laptop:
// - the portal's own address: Add returns DNS records; the first Check finds them (setting up), the second makes it live;
// - connected mailboxes: a Gmail account and an Outlook account to pick from, with labels and folders;
// - the mailbox itself: a couple of unread emails that "Check for new emails now" (or the schedule's tool) turns into
//   a new ticket and a reply. Sent emails are printed in the dev server's log instead of being sent.
import type { Harness } from '@autessa/cdk';

export interface SeedEmail {
  id: string;
  threadId: string;
  from: string;
  subject: string;
  body: string;
}

type Req = { path?: string; body?: Record<string, unknown>; inputs?: Record<string, unknown> };

export function stubPortalDomains(h: Harness, publicUrl: string): void {
  let domain: Record<string, unknown> | null = null;
  let checks = 0;
  const target = 'portal.edge.autessa.example';
  h.sdk('app.get', () => ({ app: { appId: 'ap-dev', appName: 'Quillfeather support', hostingMode: 'CUSTOM_AUTH', publicUrl } }));
  h.sdk('app.domains.add', (r: Req) => {
    const name = String(r.body?.['domainName'] ?? '');
    checks = 0;
    domain = { domainId: 'dom-dev-1', domainName: name, status: 'PENDING_TXT', cnameTarget: target, txtRecordName: `_autessa-verify.${name}`, txtRecordValue: 'av-3f9c2e7a51d84b06' };
    return { domain };
  });
  h.sdk('app.domains.status', () => ({ cnameTarget: target, domains: domain ? [domain] : [] }));
  h.sdk('app.domains.verify', () => {
    if (!domain) return { errors: ['Domain not found'] };
    checks++;
    const name = String(domain['domainName']);
    domain = checks >= 2
      ? { domainId: domain['domainId'], domainName: name, status: 'ACTIVE', cnameTarget: target, liveUrl: `https://${name}` }
      : { domainId: domain['domainId'], domainName: name, status: 'PROVISIONING', cnameTarget: target };
    return { cnameTarget: target, domains: [domain] };
  });
  h.sdk('app.domains.remove', () => {
    domain = null;
    return { success: true };
  });
}

export function stubMailboxes(h: Harness, unread: SeedEmail[], log: (line: string) => void = console.log): void {
  const gmail = [
    { connectorId: 'gm-support', connectorName: 'Support inbox', gmailAccountEmail: 'support@quillfeather.example', isActive: true },
    { connectorId: 'gm-maya', connectorName: 'Maya Chen', gmailAccountEmail: 'maya@quillfeather.example', isActive: true },
    { connectorId: 'gm-old', connectorName: 'Old help inbox', gmailAccountEmail: 'help@quillfeather.example', isActive: false },
  ];
  const outlook = [{ connectorId: 'ol-support', connectorName: 'Support (Microsoft 365)', outlookAccountEmail: 'support@quillfeather.example', displayName: 'Quillfeather Support', isActive: true }];
  const find = (list: Array<Record<string, unknown>>, r: Req) => list.find((c) => c['connectorId'] === r.body?.['connectorId']);
  h.sdk('connectors.gmail.all', () => ({ connectors: gmail }));
  h.sdk('connectors.gmail.get', (r: Req) => (find(gmail, r) ? { connector: find(gmail, r) } : { errors: ['Connector not found'] }));
  h.sdk('connectors.gmail.viewAvailableLabels', () => ({ labels: [{ labelId: 'INBOX', labelName: 'INBOX', labelType: 'system' }, { labelId: 'Label_helpdesk', labelName: 'Help desk', labelType: 'user' }, { labelId: 'Label_billing', labelName: 'Billing', labelType: 'user' }] }));
  h.sdk('connectors.outlook.all', () => ({ connectors: outlook }));
  h.sdk('connectors.outlook.get', (r: Req) => (find(outlook, r) ? { connector: find(outlook, r) } : { errors: ['Connector not found'] }));
  h.sdk('connectors.outlook.listFolders', () => ({ folders: [{ folderId: 'AAMk-inbox', displayName: 'Inbox' }, { folderId: 'AAMk-helpdesk', displayName: 'Help desk' }] }));

  // The mailbox: unread emails newest first, as Gmail lists them. Marking one read takes it off the list.
  const inbox = [...unread].reverse();
  const markRead = (r: Req) => {
    const i = inbox.findIndex((m) => m.id === r.inputs?.['messageId']);
    if (i >= 0) inbox.splice(i, 1);
    return { success: true, messageId: r.inputs?.['messageId'] };
  };
  let n = 0;
  const sent = (what: string) => (r: Req) => {
    const i = r.inputs ?? {};
    log(`[dev mailbox] ${what} from ${String(i['connectorId'])}${i['to'] ? ` to ${String(i['to'])}` : ''}${i['subject'] ? `: ${String(i['subject'])}` : ''}`);
    return { success: true, messageId: `sent-${++n}`, draftId: `draft-${n}`, threadId: 'thread-sent' };
  };
  h.tool('GmailListUnread', () => ({ success: true, totalResults: inbox.length, messages: inbox.map((m) => ({ id: m.id, threadId: m.threadId, headers: { From: m.from, Subject: m.subject }, snippet: m.body.slice(0, 80), body: m.body })) }));
  h.tool('GmailMarkAsRead', markRead);
  h.tool('GmailMoveToLabel', (r: Req) => ({ success: true, messageId: r.inputs?.['messageId'] }));
  h.tool('GmailSendEmail', sent('Sent an email'));
  h.tool('GmailCreateDraftReply', sent('Drafted a reply'));
  h.tool('GmailSendDraft', sent('Sent the drafted reply'));
  h.tool('OutlookListUnread', () => ({ success: true, totalResults: inbox.length, messages: inbox.map((m) => ({ id: m.id, subject: m.subject, from: m.from, bodyPreview: m.body.slice(0, 80) })) }));
  h.tool('OutlookGetMessage', (r: Req) => {
    const m = inbox.find((x) => x.id === r.inputs?.['messageId']);
    return m ? { success: true, email: { id: m.id, conversationId: m.threadId, subject: m.subject, from: m.from, bodyContent: m.body } } : { success: false, errorCode: 'NOT_FOUND', errorMessage: 'No such message' };
  });
  h.tool('OutlookMarkAsRead', markRead);
  h.tool('OutlookMoveToFolder', (r: Req) => ({ success: true, destinationFolderId: r.inputs?.['destinationFolderId'] }));
  h.tool('OutlookSendEmail', sent('Sent an email'));
  h.tool('OutlookCreateDraftReply', sent('Drafted a reply'));
  h.tool('OutlookSendDraft', sent('Sent the drafted reply'));
}
