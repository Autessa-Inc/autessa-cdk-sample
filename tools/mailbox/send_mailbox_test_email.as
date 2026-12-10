// Sends a short email from the support mailbox to the admin who asked, to prove the mailbox can send.
main(function (who) {
  const box = Mail.box();
  if (!box) fail('NO_MAILBOX', 'Link a support mailbox first.');
  const team = Settings.get('support_team_name');
  const sent = Mail.send(box, who.email, 'Test email from ' + team,
    'This is a test from your help desk. Replies to your customers will come from ' + box.address + '.\n\nYou don\'t need to reply.\n\n' + team);
  if (!sent) fail('EMAIL_FAILED', box.address + ' couldn\'t send the test email. Check the account\'s connection in Autessa, then try again.');
  const at = Dates.now();
  Settings.put('mailbox_test_sent_at', at);
  Audit.record(who, { entity: 'MAILBOX', action: 'mailbox_test_sent', summary: who.name + ' sent a test email from ' + box.address + ' to ' + who.email + '.' });
  return { to: who.email, from: box.address, sentAt: at };
});
