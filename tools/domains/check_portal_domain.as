// Asks Autessa to look for the address's DNS records now, instead of waiting for its own next look. Once the address is
// live the set-up step is done; going live or failing is recorded in the audit trail once, not on every check.
main(function (who) {
  const id = Settings.get('portal_domain_id');
  if (!id) fail('NOT_FOUND', 'The portal has no address of its own yet. Add one first.');
  const before = Settings.get('portal_domain_status');
  const data = PortalDomain.call('verify', { domainId: id });
  const d = (data.domains || []).find(function (x) { return x.domainId === id; });
  if (!d) {
    PortalDomain.remember(null);
    Setup.mark(who, 'portal', '');
    fail('NOT_FOUND', 'Autessa no longer has ' + (Settings.get('portal_domain') || 'that address') + ' for the portal. Add it again.');
  }
  const view = PortalDomain.view(d, data.cnameTarget);
  PortalDomain.remember(view);
  if (view.state !== before && (view.state === 'LIVE' || view.state === 'FAILED')) {
    Audit.record(who, {
      entity: 'PORTAL_DOMAIN', action: view.state === 'LIVE' ? 'portal_domain_live' : 'portal_domain_failed',
      summary: view.state === 'LIVE' ? 'The portal is live at ' + view.liveUrl + '.' : 'Autessa couldn\'t verify the portal address ' + view.domain + '.',
      before: { state: before || null }, after: { state: view.state },
    });
  }
  if (view.state === 'LIVE') Setup.mark(who, 'portal', 'DONE');
  return view;
});
