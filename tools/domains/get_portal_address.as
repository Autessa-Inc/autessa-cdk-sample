// The customer portal's addresses: the one Autessa gives it, and its own address if an admin added one, as Autessa
// sees it now. Reads only; "Check" (check_portal_domain) is what records a change.
main(function () {
  const app = autessa.app.get({ appId: PortalDomain.appId() });
  const a = app && app.ok !== false && app.data ? app.data.app || app.data : {};
  return {
    autessaUrl: a.publicUrl || null,
    domain: PortalDomain.current(),
  };
});
