import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError, getArticle, updateArticle } from '../api/articles';
import { ArticleForm } from '../components/ArticleForm';
import { ArrowLeftIcon } from '../components/Icons';
import { Layout } from '../components/Layout';
import type { Article, ArticleInput, ArticleStatus, FieldErrors } from '../types/article';

const STATUS_LABELS: Record<ArticleStatus, string> = {
  publish: 'Published',
  draft: 'Draft',
  thrash: 'Trashed',
};

export function EditArticlePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const articleId = Number(id);

  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<ArticleStatus | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [serverFieldErrors, setServerFieldErrors] = useState<FieldErrors | undefined>();

  useEffect(() => {
    if (!Number.isInteger(articleId) || articleId <= 0) {
      setLoadError('Invalid article ID.');
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setLoadError(null);

    getArticle(articleId)
      .then((data) => {
        if (!cancelled) {
          setArticle(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          if (err instanceof ApiError && err.status === 404) {
            setLoadError('This article no longer exists.');
          } else {
            setLoadError(err instanceof ApiError ? err.message : 'Unable to load article.');
          }
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [articleId]);

  async function handleSubmit(input: ArticleInput) {
    if (!article) return;
    setSubmitting(input.status);
    setServerError(null);
    setServerFieldErrors(undefined);

    try {
      await updateArticle(article.id, input);
      navigate(input.status === 'draft' ? '/?tab=draft' : '/');
    } catch (err) {
      if (err instanceof ApiError) {
        setServerFieldErrors(err.fieldErrors);
        setServerError(err.fieldErrors ? 'Please fix the highlighted fields.' : err.message);
      } else {
        setServerError('Could not update the article. Please try again.');
      }
      setSubmitting(null);
    }
  }

  return (
    <Layout variant="editor">
      <Link to="/" className="back-link">
        <ArrowLeftIcon />
        Back to All Posts
      </Link>

      <div className="page-header">
        <div className="page-header-copy">
          <div className="page-title-row">
            <h1 className="page-title">Edit Article</h1>
            {article && (
              <span className={`badge badge--${article.status}`}>{STATUS_LABELS[article.status]}</span>
            )}
          </div>
        </div>
      </div>

      <div className="panel panel--padded">
        {loading ? (
          <div className="skeleton-stack" aria-live="polite" aria-label="Loading article">
            <div className="skeleton-bar skeleton-bar--heading" />
            <div className="skeleton-bar skeleton-bar--short" />
            <div className="skeleton-bar skeleton-bar--line" />
            <div className="skeleton-bar skeleton-bar--line" />
            <div className="skeleton-bar skeleton-bar--short" />
          </div>
        ) : loadError || !article ? (
          <div className="state-block">
            <h2 className="state-title">Article unavailable</h2>
            <p className="state-text">{loadError ?? 'Unable to find the requested article.'}</p>
            <Link to="/" className="btn btn--secondary">
              Return to All Posts
            </Link>
          </div>
        ) : (
          <ArticleForm
            key={article.id}
            initialValues={{
              title: article.title,
              content: article.content,
              category: article.category,
            }}
            submitting={submitting}
            serverError={serverError}
            serverFieldErrors={serverFieldErrors}
            onSubmit={(input) => void handleSubmit(input)}
          />
        )}
      </div>
    </Layout>
  );
}
