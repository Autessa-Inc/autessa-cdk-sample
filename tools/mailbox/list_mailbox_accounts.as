// The Gmail or Outlook accounts connected in Autessa that the admin can use. Connecting one is done in Autessa itself
// (the guide opens that page), because it is the account owner's own sign-in with Google or Microsoft.
main(function () {
  const provider = Input.text('provider', { required: true, oneOf: MAIL_PROVIDERS, label: 'Email provider' });
  const r = provider === 'GMAIL' ? autessa.connectors.gmail.all({}) : autessa.connectors.outlook.all({});
  if (!r || r.ok === false) {
    console.log(provider + ' connectors.all failed: ' + JSON.stringify(r && (r.errors || r.errorMessage)));
    fail('MAILBOX_UNAVAILABLE', 'We couldn\'t read your connected ' + (provider === 'GMAIL' ? 'Gmail' : 'Outlook') + ' accounts just now. Please try again in a moment.');
  }
  const linked = Settings.get('mailbox_connector_id');
  return {
    provider: provider,
    accounts: ((r.data && r.data.connectors) || []).map(function (c) {
      return {
        connectorId: c.connectorId, name: c.connectorName || c.displayName || '',
        address: String(c.gmailAccountEmail || c.outlookAccountEmail || '').toLowerCase() || null,
        active: c.isActive !== false, linked: !!linked && c.connectorId === linked,
      };
    }),
  };
});
