// The customer portal's own address (a custom domain such as support.example.com). Autessa attaches it to the portal
// app and gives the DNS records to create; a person creates them at their DNS provider, then "Check" asks Autessa to
// look again. The portal app's tenant id comes from the deploy ({{ref:CustomerPortal}} in the tool's header).
const PortalDomain = {
  appId() {
    const id = typeof PORTAL_APP_ID === 'string' ? PORTAL_APP_ID : '';
    if (!id || id.indexOf('{{') === 0) fail('NOT_DEPLOYED', 'The customer portal isn\'t deployed yet. Deploy the help desk, then try again.');
    return id;
  },

  /** A domain call on the portal app. Fails with a plain message when Autessa refuses it. */
  call(method, body) {
    const r = autessa.app.domains[method](Object.assign({ appId: PortalDomain.appId() }, body || {}));
    if (!r || r.ok === false || (r.errors && r.errors.length)) {
      const why = String(((r && (r.errors || [])) || []).join(' ') || (r && r.errorMessage) || '').toLowerCase();
      console.log('app.domains.' + method + ' failed: ' + why);
      if (why.indexOf('already') >= 0 || why.indexOf('in use') >= 0) fail('DOMAIN_TAKEN', 'That address is already used by another app. Choose a different one, or remove it from the other app first.');
      if (why.indexOf('admin') >= 0 || why.indexOf('access') >= 0 || why.indexOf('permission') >= 0) fail('NOT_ALLOWED', 'You need Admin access to the customer portal app in Autessa to change its address. Ask the person who deployed the help desk.');
      if (why.indexOf('not found') >= 0) fail('NOT_FOUND', 'Autessa no longer has that address for the portal. Add it again.');
      fail('DOMAIN_FAILED', 'Autessa couldn\'t change the portal\'s address just now. Please try again in a moment.');
    }
    return r.data || {};
  },

  /** support.example.com from what a person typed (a web address, capitals and a trailing slash are fine). */
  hostname(raw) {
    const v = String(raw || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/\.$/, '');
    if (!v) fail('MISSING_INPUT', 'Please enter the address, such as support.example.com.');
    if (!/^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(v)) fail('BAD_INPUT', 'That doesn\'t look like a web address. Enter one such as support.example.com.');
    if (v.split('.').length < 3) fail('BAD_INPUT', 'Use a subdomain such as support.' + v + '. A bare domain can\'t point to the portal.');
    if (/(^|\.)autessa\.com$/.test(v)) fail('BAD_INPUT', 'Use an address on your own domain.');
    return v;
  },

  STATES: {
    PENDING_TXT: ['WAITING', 'Waiting for your DNS records'],
    PENDING_DNS: ['WAITING', 'Waiting for your DNS records'],
    PROVISIONING: ['SETTING_UP', 'DNS records found. Setting up a secure connection'],
    ACTIVE: ['LIVE', 'Verified and live'],
    FAILED: ['FAILED', 'We couldn\'t verify this address'],
    DISABLED: ['OFF', 'Turned off'],
    REMOVED: ['OFF', 'Removed'],
  },

  /** The domain as the guide shows it: a plain state, what to do next, and the exact DNS records to create. */
  view(d, cnameTarget) {
    const s = PortalDomain.STATES[d.status] || ['WAITING', 'Waiting for your DNS records'];
    const target = d.cnameTarget || cnameTarget || '';
    const records = [];
    if (d.txtRecordName && d.txtRecordValue) records.push({ type: 'TXT', name: d.txtRecordName, value: d.txtRecordValue, purpose: 'Proves you own the domain' });
    if (target) records.push({ type: 'CNAME', name: d.domainName, value: target, purpose: 'Points the address at your portal' });
    const next = {
      WAITING: 'Create the records below at your DNS provider, then choose Check. DNS changes can take from a few minutes to a few hours.',
      SETTING_UP: 'Nothing to do. This usually takes a few minutes; choose Check again shortly.',
      LIVE: 'Your portal is live at https://' + d.domainName + '.',
      FAILED: 'Check that each record below matches exactly (no extra dots or spaces), then choose Check again. If it keeps failing, remove the address and add it again.',
      OFF: 'This address no longer serves the portal. Add it again to use it.',
    }[s[0]];
    return {
      id: d.domainId, domain: d.domainName, status: d.status, state: s[0], headline: s[1], next: next, records: records,
      liveUrl: s[0] === 'LIVE' ? (d.liveUrl || 'https://' + d.domainName) : null,
      detail: s[0] === 'FAILED' && d.statusDetail ? String(d.statusDetail).replace(/[\r\n\t]+/g, ' ').slice(0, 200) : null,
    };
  },

  /** The saved address's current view from Autessa, or null when the portal has none. */
  current() {
    const id = Settings.get('portal_domain_id');
    if (!id) return null;
    const data = PortalDomain.call('status', {});
    const d = (data.domains || []).find(function (x) { return x.domainId === id; });
    return d ? PortalDomain.view(d, data.cnameTarget) : null;
  },

  /** Saves what the guide needs to show the address after a reload. */
  remember(view) {
    Settings.put('portal_domain', view ? view.domain : '');
    Settings.put('portal_domain_id', view ? view.id : '');
    Settings.put('portal_domain_status', view ? view.state : '');
    Settings.put('portal_domain_live_url', view && view.liveUrl ? view.liveUrl : '');
  },
};
