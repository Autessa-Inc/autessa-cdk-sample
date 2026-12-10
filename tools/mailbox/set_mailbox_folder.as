// Chooses where handled emails are filed. The folder must be one the mailbox has, so a typo can't lose emails.
main(function (who) {
  const box = Mail.box();
  if (!box) fail('NO_MAILBOX', 'Link a support mailbox first.');
  const folderId = Input.text('folderId', { max: 300, label: 'Folder' });
  let name = '';
  if (folderId) {
    const r = box.provider === 'GMAIL' ? autessa.connectors.gmail.viewAvailableLabels({ connectorId: box.connectorId }) : autessa.connectors.outlook.listFolders({ connectorId: box.connectorId });
    const d = (r && r.data) || {};
    const found = box.provider === 'GMAIL'
      ? (d.labels || []).find(function (l) { return l.labelId === folderId; })
      : (d.folders || []).find(function (f) { return f.folderId === folderId; });
    if (!found) fail('NOT_FOUND', 'The mailbox doesn\'t have that ' + (box.provider === 'GMAIL' ? 'label' : 'folder') + '. Choose one from the list.');
    name = found.labelName || found.displayName || folderId;
  }
  const before = Settings.get('mailbox_folder_name');
  Settings.put('mailbox_folder_id', folderId || '');
  Settings.put('mailbox_folder_name', name);
  Audit.record(who, { entity: 'MAILBOX', action: 'mailbox_folder_set', summary: who.name + (name ? ' chose to file handled emails in "' + name + '".' : ' chose to leave handled emails in the inbox.'), before: { folder: before || null }, after: { folder: name || null } });
  return { folderName: name || null };
});
