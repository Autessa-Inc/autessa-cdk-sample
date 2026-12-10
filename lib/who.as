// Who is calling. Only identity Autessa vouches for counts:
// - appUserEmail is set by Autessa for a visitor signed in to the customer portal, and a caller can't supply it.
// - Staff are signed-in members of your Autessa company. Their role (agent, lead, admin) and team come from the
//   StaffMembers table, which admins keep on the Team screen.
// Nothing here reads an email, a role or a team from a tool's inputs.
const Who = {
  why: '',
  member() {
    const me = autessa.user.role({});
    if (me && me.ok && me.data && me.data.user && me.data.user.email) return String(me.data.user.email).toLowerCase();
    return null;
  },
  current() {
    const portalEmail = variables.get('appUserEmail');
    if (portalEmail) {
      // A staff-only tool doesn't read Customers, and a customer can't call it anyway.
      if (!TABLES.Customers) return { kind: 'customer', role: 'customer', email: String(portalEmail).toLowerCase() };
      // Row security lets a customer read only their own row, so this finds them or nothing.
      const c = Db.one('Customers', [Db.eq('email', String(portalEmail).toLowerCase())]);
      return c ? { kind: 'customer', role: 'customer', email: c.email, name: c.display_name || c.email, customerId: c.id, accountId: c.account_id } : null;
    }
    const email = Who.member();
    if (!email) return null;
    if (!TABLES.StaffMembers) return { kind: 'member', role: 'member', email: email, name: email };
    const s = Db.one('StaffMembers', [Db.eq('email', email), Db.eq('active', true)]);
    if (!s) {
      Who.why = email;
      return { kind: 'member', role: 'member', email: email, name: email };
    }
    return { kind: 'staff', role: String(s.staff_role).toLowerCase(), email: email, name: s.name || email, staffId: s.id, teamId: s.team_id || null };
  },
  need(roles) {
    const who = Who.current();
    if (!who) fail('SIGN_IN_NEEDED', 'Please sign in to continue.');
    if (roles.indexOf(who.role) < 0) {
      if (who.kind === 'member' && TABLES.StaffMembers) fail('NOT_ALLOWED', 'You are not on the help desk team yet. Ask an admin to add you on the Team screen.');
      fail('NOT_ALLOWED', 'You do not have access to this action.');
    }
    return who;
  },
  isAdmin(who) { return who.role === 'admin' || who.role === 'automation'; },
};
