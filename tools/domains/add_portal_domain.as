// Gives the portal its own address. Autessa answers with the DNS records to create; nothing is live until they exist.
// The portal keeps one address: to change it, the admin chooses Replace, which removes the current one first.
main(function (who) {
  const domain = PortalDomain.hostname(Input.text('domain', { required: true, max: 260, label: 'Address' }));
  const current = Settings.get('portal_domain');
  if (current && current === domain) fail('DUPLICATE', domain + ' is already the portal\'s address. Choose Check to see where it stands.');
  if (current && Input.bool('replace') !== true) fail('DOMAIN_EXISTS', 'The portal already uses ' + current + '. Choose Replace to use ' + domain + ' instead.');
  if (current) {
    try { PortalDomain.call('remove', { domainId: Settings.get('portal_domain_id') }); } catch (e) { if (!(e instanceof HelpdeskError) || e.code !== 'NOT_FOUND') throw e; }
  }

  const data = PortalDomain.call('add', { domainName: domain });
  if (!data.domain) fail('DOMAIN_FAILED', 'Autessa couldn\'t change the portal\'s address just now. Please try again in a moment.');
  const view = PortalDomain.view(data.domain, data.domain.cnameTarget);
  PortalDomain.remember(view);
  Audit.record(who, {
    entity: 'PORTAL_DOMAIN', action: current ? 'portal_domain_replaced' : 'portal_domain_added',
    summary: who.name + (current ? ' replaced the portal address ' + current + ' with ' + domain : ' added the portal address ' + domain) + '. It is waiting for DNS records.',
    before: current ? { domain: current } : undefined, after: { domain: domain, status: view.status },
  });
  if (current) Setup.mark(who, 'portal', '');
  return view;
});
