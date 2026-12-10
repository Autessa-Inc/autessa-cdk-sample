// Stops using the portal's own address. The portal stays reachable at its Autessa address.
main(function (who) {
  const id = Settings.get('portal_domain_id');
  const domain = Settings.get('portal_domain');
  if (!id) fail('NOT_FOUND', 'The portal has no address of its own to remove.');
  try { PortalDomain.call('remove', { domainId: id }); } catch (e) { if (!(e instanceof HelpdeskError) || e.code !== 'NOT_FOUND') throw e; }
  PortalDomain.remember(null);
  Audit.record(who, { entity: 'PORTAL_DOMAIN', action: 'portal_domain_removed', summary: who.name + ' removed the portal address ' + domain + '.', before: { domain: domain } });
  Setup.mark(who, 'portal', '');
  return { removed: domain };
});
