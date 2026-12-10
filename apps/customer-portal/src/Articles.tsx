// Help articles: a debounced search, and the list both the home screen and Open a ticket show.
import { useEffect, useState } from 'react';
import { callTool, type Article } from './api';

/** Articles matching `query`, searched 400 ms after the last keystroke. Short queries show nothing. */
export function useArticleSearch(query: string, minLength = 3): { articles: Article[]; searching: boolean } {
  const [articles, setArticles] = useState<Article[]>([]);
  const [searching, setSearching] = useState(false);
  useEffect(() => {
    const q = query.trim();
    if (q.length < minLength) {
      setArticles([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    let live = true;
    const timer = setTimeout(() => {
      callTool<{ articles: Article[] }>('search_articles', { query: q })
        .then((r) => { if (live) setArticles(r.articles); })
        .catch(() => { if (live) setArticles([]); })
        .finally(() => { if (live) setSearching(false); });
    }, 400);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [query, minLength]);
  return { articles, searching };
}

export function ArticleList({ articles, onRead }: { articles: Article[]; onRead: (a: Article) => void }) {
  return (
    <ul className="articles">
      {articles.map((a) => (
        <li key={a.id}>
          <span className="article-title">
            <span className="article-icon" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M4 2.5h5.5L12.5 5.5v8h-8.5z" /><path d="M9.5 2.5v3h3M6.5 8.5h4M6.5 11h4" /></svg>
            </span>
            <span>
              {a.title}
              {a.category ? <span className="article-category">{a.category}</span> : null}
            </span>
          </span>
          <button type="button" className="link-button" onClick={() => onRead(a)} aria-label={`Read ${a.title}`}>Read</button>
        </li>
      ))}
    </ul>
  );
}
