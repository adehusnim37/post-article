import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ApiError, listAllArticles } from '../api/articles';
import { ArrowLeftIcon, ArrowRightIcon } from '../components/Icons';
import { Layout } from '../components/Layout';
import type { Article } from '../types/article';

const PAGE_SIZE = 3;

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
});

function formatDate(raw: string): string {
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return '';
  return dateFormatter.format(parsed);
}

function splitParagraphs(content: string): string[] {
  return content
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function PreviewPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [published, setPublished] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPublished = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const all = await listAllArticles();
      setPublished(all.filter((a) => a.status === 'publish'));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load published articles.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPublished();
  }, [loadPublished]);

  const totalPages = Math.max(1, Math.ceil(published.length / PAGE_SIZE));
  const rawPage = Number(searchParams.get('page') ?? '1');
  const currentPage =
    Number.isInteger(rawPage) && rawPage >= 1 && rawPage <= totalPages ? rawPage : 1;

  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const pageItems = published.slice(startIndex, startIndex + PAGE_SIZE);

  function goToPage(page: number) {
    if (page <= 1) {
      setSearchParams({}, { replace: false });
    } else {
      setSearchParams({ page: String(page) }, { replace: false });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <Layout variant="read">
      <div className="page-header">
        <div className="page-header-copy">
          <h1 className="page-title">Preview</h1>
          {!loading && published.length > 0 && (
            <p className="page-subtitle">
              Showing {startIndex + 1}–{startIndex + pageItems.length} of {published.length} published{' '}
              {published.length === 1 ? 'article' : 'articles'}
            </p>
          )}
        </div>
      </div>

      {error && (
        <div className="alert-banner" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn--secondary btn--sm" onClick={() => void loadPublished()}>
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="blog-stream" aria-live="polite" aria-label="Loading published articles">
          {[0, 1].map((card) => (
            <div key={card} className="blog-entry">
              <div className="skeleton-stack">
                <div className="skeleton-bar skeleton-bar--cat" />
                <div className="skeleton-bar skeleton-bar--heading" />
                <div className="skeleton-bar skeleton-bar--line" />
                <div className="skeleton-bar skeleton-bar--line" />
                <div className="skeleton-bar skeleton-bar--short" />
              </div>
            </div>
          ))}
        </div>
      ) : published.length === 0 ? (
        <div className="panel">
          <div className="state-block">
            <h2 className="state-title">Nothing published yet</h2>
            <p className="state-text">
              Only articles with status Publish appear in the blog preview.
            </p>
            <Link to="/new" className="btn btn--primary">
              Write your first article
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="blog-stream">
            {pageItems.map((article) => {
              const dateLabel = formatDate(article.created_date);
              const paragraphs = splitParagraphs(article.content);
              return (
                <article key={article.id} className="blog-entry">
                  <h2 className="blog-entry-title">{article.title}</h2>
                  <div className="blog-entry-meta">
                    <span className="badge">{article.category}</span>
                    {dateLabel && <time dateTime={article.created_date}>{dateLabel}</time>}
                  </div>
                  <div className="blog-entry-body">
                    {paragraphs.length > 0 ? (
                      paragraphs.map((text, idx) => <p key={idx}>{text}</p>)
                    ) : (
                      <p>{article.content}</p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {totalPages > 1 && (
            <nav className="pagination" aria-label="Blog pagination">
              <button
                type="button"
                className="btn btn--secondary"
                disabled={currentPage <= 1}
                onClick={() => goToPage(currentPage - 1)}
              >
                <ArrowLeftIcon />
                Previous
              </button>

              <div className="pagination-pages">
                {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    className="page-btn"
                    aria-current={page === currentPage ? 'page' : undefined}
                    onClick={() => goToPage(page)}
                  >
                    {page}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="btn btn--secondary"
                disabled={currentPage >= totalPages}
                onClick={() => goToPage(currentPage + 1)}
              >
                Next
                <ArrowRightIcon />
              </button>
            </nav>
          )}
        </>
      )}
    </Layout>
  );
}
