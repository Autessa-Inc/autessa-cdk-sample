// Saved replies. A macro's body can use these variables; anything else in {{ }} is left as typed, so the agent sees it.
const Macros = {
  VARIABLES: ['customer.first_name', 'customer.name', 'account.name', 'agent.first_name', 'agent.name', 'ticket.id', 'ticket.subject', 'company.name'],
  firstName(name) { return String(name || '').trim().split(/\s+/)[0] || ''; },
  render(body, v) {
    return String(body).replace(/\{\{\s*([a-z_]+\.[a-z_]+)\s*\}\}/g, function (m, key) {
      return Object.prototype.hasOwnProperty.call(v, key) && v[key] !== null && v[key] !== undefined ? String(v[key]) : m;
    });
  },
  values(ticket, customer, account, who) {
    const name = customer ? customer.display_name || customer.email : '';
    return {
      'customer.first_name': Macros.firstName(name), 'customer.name': name, 'account.name': account ? account.name : '',
      'agent.first_name': Macros.firstName(who.name), 'agent.name': who.name,
      'ticket.id': ticket.id, 'ticket.subject': ticket.subject, 'company.name': Settings.get('company_name'),
    };
  },
};
