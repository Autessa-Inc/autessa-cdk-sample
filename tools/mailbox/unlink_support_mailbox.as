// Stops using the support mailbox. The account stays connected in Autessa; the desk just no longer reads or sends from it.
main(function (who) {
  const box = Mail.box();
  if (!box) fail('NO_MAILBOX', 'No support mailbox is linked.');
  ['mailbox_provider', 'mailbox_connector_id', 'mailbox_address', 'mailbox_folder_id', 'mailbox_folder_name', 'mailbox_test_sent_at', 'mailbox_last_error'].forEach(function (k) { Settings.put(k, ''); });
  Audit.record(who, { entity: 'MAILBOX', action: 'mailbox_unlinked', summary: who.name + ' stopped using ' + box.address + ' as the support mailbox.', before: { provider: box.provider, address: box.address } });
  Setup.mark(who, 'email', '');
  return { unlinked: box.address };
});
