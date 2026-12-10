// The saved replies, by title. Admins also see the ones turned off, so they can turn them back on.
main(function (who) {
  const rows = Db.all('Macros', Who.isAdmin(who) ? [] : [Db.eq('active', true)]);
  rows.sort(function (a, b) { return String(a.title).localeCompare(String(b.title)); });
  return {
    macros: rows.map(function (m) { return { id: m.id, title: m.title, body: m.body, active: m.active === true }; }),
    variables: Macros.VARIABLES.map(function (v) { return '{{' + v + '}}'; }),
  };
});
