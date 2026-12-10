// Where the set-up guide stands. Someone not on the desk learns only whether they may start it (the stage's first
// admin, while nobody is on the desk); an admin gets everything the guide shows, read from Settings.
main(function (who) {
  if (who.kind !== 'staff') {
    const empty = !Db.query('StaffMembers', [], { pageSize: 1 }).length;
    const first = !!FIRST_ADMIN_EMAIL && who.email === String(FIRST_ADMIN_EMAIL).toLowerCase();
    return { onDesk: false, canSetUp: empty && first, email: who.email };
  }
  const staff = Db.all('StaffMembers', [Db.eq('active', true)]).filter(function (s) { return s.staff_role !== 'AUTOMATION'; });
  const teams = Db.all('Teams', [Db.eq('active', true)]);
  const web = String(AUTESSA_WEB_ADDRESS || 'https://builder.autessa.com').replace(/\/+$/, '');
  const provider = Settings.get('mailbox_provider') || null;
  return {
    onDesk: true,
    canSetUp: false,
    completedAt: Setup.completedAt(),
    steps: Setup.steps(),
    company: Company.profile(),
    team: { people: staff.length, teams: teams.length },
    portal: {
      domain: Settings.get('portal_domain') || null,
      state: Settings.get('portal_domain_status') || null,
      liveUrl: Settings.get('portal_domain_live_url') || null,
    },
    mailbox: {
      provider: provider,
      address: provider ? Settings.get('mailbox_address') || null : null,
      folderName: Settings.get('mailbox_folder_name') || null,
      testSentAt: Settings.get('mailbox_test_sent_at') || null,
      lastCheckedAt: Settings.get('mailbox_last_checked_at') || null,
      lastError: Settings.get('mailbox_last_error') || null,
    },
    links: { GMAIL: web + '/connectors/gmail', OUTLOOK: web + '/connectors/outlook' },
  };
});
