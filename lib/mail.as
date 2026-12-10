// The support mailbox: a Gmail or Outlook account a person connected in Autessa, linked to the desk in the set-up guide.
// Its connection id lives in Settings, and each call passes it to the native mail tool this tool declared in `calls`
// (CALLS in the header), so a tool can only use the mail actions it asked for.
const MAIL_PROVIDERS = ['GMAIL', 'OUTLOOK'];

const Mail = {
  /** The linked mailbox, or null when none is linked. */
  box() {
    const provider = Settings.get('mailbox_provider');
    const connectorId = Settings.get('mailbox_connector_id');
    if (!provider || !connectorId) return null;
    return { provider: provider, connectorId: connectorId, address: String(Settings.get('mailbox_address') || '').toLowerCase(), folderId: Settings.get('mailbox_folder_id') || null };
  },

  /** Runs one native mail tool and returns its result ({ success, ... }). */
  call(logicalId, args) {
    const id = CALLS[logicalId];
    if (!id) fail('NOT_ALLOWED', 'This action is not set up to use the support mailbox.');
    const raw = tools.invokeById(id, JSON.stringify(args));
    let r = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (r && r.result !== undefined) r = typeof r.result === 'string' ? JSON.parse(r.result) : r.result;
    return r || {};
  },
  ok(r) { return !!r && r.success !== false && !r.error && !(r.errors && r.errors.length); },
  why(r) { return String((r && (r.errorMessage || r.message || r.errorCode)) || 'no reply'); },
  tool(box, gmail, outlook) { return box.provider === 'GMAIL' ? gmail : outlook; },

  /** Sends a new email from the mailbox. Returns true when the provider accepted it. */
  send(box, to, subject, body) {
    const r = Mail.call(Mail.tool(box, 'GmailSendEmail', 'OutlookSendEmail'), { connectorId: box.connectorId, to: to, subject: subject, body: body });
    if (!Mail.ok(r)) console.log('mailbox send failed: ' + Mail.why(r));
    return Mail.ok(r);
  },

  /** Replies in the thread of one of the customer's emails: a draft reply, then send it. */
  reply(box, messageId, body) {
    const gmail = box.provider === 'GMAIL';
    const draft = gmail
      ? Mail.call('GmailCreateDraftReply', { connectorId: box.connectorId, originalMessageId: messageId, replyBody: body })
      : Mail.call('OutlookCreateDraftReply', { connectorId: box.connectorId, messageId: messageId, body: body });
    if (!Mail.ok(draft) || !draft.draftId) { console.log('mailbox draft reply failed: ' + Mail.why(draft)); return false; }
    const sent = gmail
      ? Mail.call('GmailSendDraft', { connectorId: box.connectorId, draftId: draft.draftId })
      : Mail.call('OutlookSendDraft', { connectorId: box.connectorId, messageId: draft.draftId });
    if (!Mail.ok(sent)) console.log('mailbox send draft failed: ' + Mail.why(sent));
    return Mail.ok(sent);
  },

  /**
   * Unread emails, oldest first, as { id, threadId, from, subject, body, receivedAt }. Outlook's list has only a
   * preview, so each email is read in full for its text and conversation. Null when the mailbox can't be read.
   */
  unread(box, max) {
    if (box.provider === 'GMAIL') {
      const r = Mail.call('GmailListUnread', { connectorId: box.connectorId, maxResults: max });
      if (!Mail.ok(r)) return { error: Mail.why(r) };
      return { messages: (r.messages || []).slice().reverse().map(function (m) {
        const h = m.headers || {};
        return { id: m.id, threadId: m.threadId || null, from: h.From || '', subject: h.Subject || '', body: m.body || m.snippet || '', receivedAt: h.Date || null };
      }) };
    }
    const r = Mail.call('OutlookListUnread', { connectorId: box.connectorId, maxResults: max });
    if (!Mail.ok(r)) return { error: Mail.why(r) };
    const out = [];
    (r.messages || []).slice().reverse().forEach(function (m) {
      const full = Mail.call('OutlookGetMessage', { connectorId: box.connectorId, messageId: m.id });
      const e = Mail.ok(full) && full.email ? full.email : m;
      out.push({ id: m.id, threadId: e.conversationId || null, from: e.from || m.from || '', subject: e.subject || m.subject || '', body: Email.text(e.bodyContent || e.bodyPreview || m.bodyPreview || ''), receivedAt: e.receivedDateTime || m.receivedDateTime || null });
    });
    return { messages: out };
  },

  /** Marks an email read, and files it in the chosen label or folder if there is one. */
  done(box, messageId) {
    const read = Mail.call(Mail.tool(box, 'GmailMarkAsRead', 'OutlookMarkAsRead'), { connectorId: box.connectorId, messageId: messageId });
    if (!Mail.ok(read)) console.log('mark as read failed: ' + Mail.why(read));
    if (!box.folderId) return Mail.ok(read);
    const moved = box.provider === 'GMAIL'
      ? Mail.call('GmailMoveToLabel', { connectorId: box.connectorId, messageId: messageId, addLabelIds: [box.folderId], removeLabelIds: ['INBOX'] })
      : Mail.call('OutlookMoveToFolder', { connectorId: box.connectorId, messageId: messageId, destinationFolderId: box.folderId });
    if (!Mail.ok(moved)) console.log('filing failed: ' + Mail.why(moved));
    return Mail.ok(read);
  },
};

// Reading and writing email text.
const Email = {
  /** "Ana Ortiz <ana@example.com>" or "ana@example.com" -> { email, name }. */
  address(raw) {
    const s = String(raw || '').trim();
    const m = /^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/.exec(s);
    const email = String(m ? m[2] : s).trim().toLowerCase();
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) return { email: null, name: null };
    const name = m && m[1].trim() ? m[1].trim() : null;
    return { email: email, name: name };
  },
  prefix() { return Settings.get('ticket_reference_prefix') || 'QF'; },
  /** The reference that goes in a subject: QF-1042. */
  ref(id) { return Email.prefix() + '-' + id; },
  /** The ticket number a subject refers to, as [QF-1042] (any prefix) or the older [ticket #1042]; else null. */
  refIn(subject) {
    const m = /\[(?:[A-Za-z]{2,5}-|ticket #)(\d{1,9})\]/.exec(String(subject || ''));
    return m ? parseInt(m[1], 10) : null;
  },
  /** "Re: <subject> [QF-1042]", keeping one Re: and one reference. */
  replySubject(t) {
    const base = String(t.subject || '').replace(/\s*\[(?:[A-Za-z]{2,5}-|ticket #)\d+\]\s*/g, ' ').replace(/^\s*(re|fwd?):\s*/i, '').trim();
    return 'Re: ' + base + ' [' + Email.ref(t.id) + ']';
  },
  /** Plain text from an HTML body. */
  text(body) {
    const s = String(body || '');
    if (!/<[a-z][\s\S]*>/i.test(s)) return s;
    return s.replace(/<(br|\/p|\/div)[^>]*>/gi, '\n').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, '\'').replace(/&quot;/g, '"');
  },
  /** The new part of a reply: drops the quoted earlier messages most mail apps add below it. */
  newPart(body) {
    const lines = String(body || '').replace(/\r\n/g, '\n').split('\n');
    const out = [];
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      if (/^On .{4,200} wrote:\s*$/.test(l) || /^-{2,}\s*Original Message\s*-{2,}/i.test(l) || /^From: .+/.test(l) && i > 0 && /^\s*$/.test(lines[i - 1])) break;
      if (/^\s*>/.test(l)) continue;
      out.push(l);
    }
    return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  },
};
