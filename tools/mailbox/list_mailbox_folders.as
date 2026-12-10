// The support mailbox's labels (Gmail) or folders (Outlook), to choose where handled emails go.
main(function () {
  const box = Mail.box();
  if (!box) fail('NO_MAILBOX', 'Link a support mailbox first.');
  const gmail = box.provider === 'GMAIL';
  const r = gmail ? autessa.connectors.gmail.viewAvailableLabels({ connectorId: box.connectorId }) : autessa.connectors.outlook.listFolders({ connectorId: box.connectorId });
  if (!r || r.ok === false) fail('MAILBOX_UNAVAILABLE', 'We couldn\'t read the mailbox\'s ' + (gmail ? 'labels' : 'folders') + ' just now. Please try again in a moment.');
  const d = r.data || {};
  const folders = gmail
    ? (d.labels || []).filter(function (l) { return String(l.labelType || '').toLowerCase() !== 'system' || l.labelId === 'INBOX'; }).map(function (l) { return { id: l.labelId, name: l.labelName }; })
    : (d.folders || []).map(function (f) { return { id: f.folderId, name: f.displayName }; });
  return { kind: gmail ? 'label' : 'folder', folders: folders.filter(function (f) { return f.id && f.id !== 'INBOX'; }), current: box.folderId };
});
