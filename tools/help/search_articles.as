// Find help articles for a question. Row security keeps unpublished articles from customers; we also skip drafts for
// everyone, so staff and the Triage agent suggest the same articles a customer can open.
// A small help center fits in a few pages of rows, so this scores words here. For a large one, vectorize the Articles
// table and search it semantically instead.
main(function () {
  const query = Input.text('query', { required: true, max: 300, label: 'Question' });
  const words = query.toLowerCase().split(/[^a-z0-9]+/).filter(function (w) { return w.length > 2; });
  const scored = Db.all('Articles', [Db.eq('published', true)]).map(function (a) {
    const title = String(a.title).toLowerCase();
    const body = String(a.body).toLowerCase();
    let score = 0;
    words.forEach(function (w) { if (title.indexOf(w) >= 0) score += 3; if (body.indexOf(w) >= 0) score += 1; });
    return { article: a, score: score };
  });
  const top = scored.filter(function (s) { return s.score > 0; }).sort(function (a, b) { return b.score - a.score || a.article.id - b.article.id; }).slice(0, 3);
  return { articles: top.map(function (s) { return { id: s.article.id, title: s.article.title, category: s.article.category || '', body: String(s.article.body) }; }) };
});
