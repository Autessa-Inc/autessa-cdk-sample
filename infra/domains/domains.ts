// The customer portal's own address (a custom domain). Admins only: Autessa attaches the address to the portal app
// and returns the DNS records to create; "Check" asks Autessa to look for them. The portal app's tenant id comes from
// the deploy through refs ({{ref:CustomerPortal}}), so nothing is looked up by name.
import { ADMIN, inDomain, opt, req } from './_shared';

const PORTAL = { PORTAL_APP_ID: 'CustomerPortal' };

export const tools = inDomain('domains', [
  {
    name: 'get_portal_address',
    description: 'The customer portal\'s Autessa address, and its own address (custom domain) if one was added, with its state and the DNS records to create.',
    roles: ADMIN,
    returns: 'autessaUrl and domain (null when none was added): its state, what to do next and the DNS records.',
    reads: ['Settings'],
    libs: ['settings', 'portal'],
    refs: PORTAL,
  },
  {
    name: 'add_portal_domain',
    description: 'Give the customer portal its own address, such as support.example.com. Returns the DNS records to create at your DNS provider. To change an existing address, set replace.',
    roles: ADMIN,
    args: { domain: req('string', 'The address, such as support.example.com'), replace: opt('boolean', 'true to remove the current address first') },
    returns: 'the address with its state and the DNS records to create.',
    reads: ['Settings'],
    inserts: ['Settings', 'AuditEvents'],
    updates: ['Settings'],
    libs: ['settings', 'audit', 'setup', 'portal'],
    refs: PORTAL,
  },
  {
    name: 'check_portal_domain',
    description: 'Ask Autessa to look for the portal address\'s DNS records now. Once they are found and a secure connection is set up, the address is live.',
    roles: ADMIN,
    returns: 'the address with its new state.',
    reads: ['Settings'],
    inserts: ['Settings', 'AuditEvents'],
    updates: ['Settings'],
    libs: ['settings', 'audit', 'setup', 'portal'],
    refs: PORTAL,
  },
  {
    name: 'remove_portal_domain',
    description: 'Stop using the portal\'s own address. The portal stays at its Autessa address.',
    roles: ADMIN,
    returns: 'the address that was removed.',
    reads: ['Settings'],
    inserts: ['Settings', 'AuditEvents'],
    updates: ['Settings'],
    libs: ['settings', 'audit', 'setup', 'portal'],
    refs: PORTAL,
  },
]);
