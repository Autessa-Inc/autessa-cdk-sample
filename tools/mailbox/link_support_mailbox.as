// Uses one connected account as the support mailbox. Autessa is asked about the account first, so only an account the
// admin can see in Autessa, and whose connection works, can be linked.
main(function (who) {
  const provider = Input.text('provider', { required: true, oneOf: MAIL_PROVIDERS, label: 'Email provider' });
  const connectorId = Input.text('connectorId', { required: true, max: 100, label: 'Mailbox' });
  const r = provider === 'GMAIL' ? autessa.connectors.gmail.get({ connectorId: connectorId }) : autessa.connectors.outlook.get({ connectorId: connectorId });
  const c = r && r.ok !== false && r.data ? r.data.connector || r.data : null;
  if (!c || !c.connectorId) fail('NOT_FOUND', 'We couldn\'t find that account in Autessa. Connect it there first, then choose it again.');
  if (c.isActive === false) fail('MAILBOX_INACTIVE', 'That account\'s connection has stopped working. Reconnect it in Autessa, then choose it again.');
  const address = String(c.gmailAccountEmail || c.outlookAccountEmail || '').toLowerCase();
  if (!address) fail('NOT_FOUND', 'That account has no email address in Autessa. Reconnect it there, then choose it again.');

  const before = Mail.box();
  Settings.put('mailbox_provider', provider);
  Settings.put('mailbox_connector_id', c.connectorId);
  Settings.put('mailbox_address', address);
  if (!before || before.connectorId !== c.connectorId) {
    Settings.put('mailbox_folder_id', '');
    Settings.put('mailbox_folder_name', '');
    Settings.put('mailbox_test_sent_at', '');
    Settings.put('mailbox_last_error', '');
  }
  Audit.record(who, {
    entity: 'MAILBOX', action: 'mailbox_linked',
    summary: who.name + ' linked ' + address + ' (' + (provider === 'GMAIL' ? 'Gmail' : 'Outlook') + ') as the support mailbox' + (before && before.address !== address ? ', replacing ' + before.address : '') + '.',
    before: before ? { provider: before.provider, address: before.address } : undefined, after: { provider: provider, address: address },
  });
  Setup.mark(who, 'email', 'DONE');
  return { provider: provider, address: address };
});
