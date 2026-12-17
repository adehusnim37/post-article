import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ApiError, deleteArticle, listAllArticles, updateArticle } from '../api/articles';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EditIcon, PlusIcon, TrashIcon } from '../components/Icons';
import { Layout } from '../components/Layout';
import type { Article, ArticleStatus } from '../types/article';

const TABS: { key: ArticleStatus; label: string; emptyTitle: string; emptyBody: string }[] = [
  {
    key: 'publish',
    label: 'Published',
    emptyTitle: 'No published articles yet',
    emptyBody: 'Publish a draft or write a new article to make it appear here and in Preview.',
  },
  {
    key: 'draft',
    label: 'Drafts',
    emptyTitle: 'No drafts saved',
    emptyBody: 'Articles saved as drafts stay private here until you are ready to publish them.',
  },
  {
    key: 'thrash',
    label: 'Trashed',
    emptyTitle: 'Trash is empty',
    emptyBody: 'Articles removed from Published or Drafts are moved here before permanent deletion.',
  },
];

function parseTab(raw: string | null): ArticleStatus {
  if (raw === 'draft' || raw === 'thrash') return raw;
  return 'publish';
}

interface ToastState {
  message: string;
  undoArticle?: Article;
}

export function AllPostsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = parseTab(searchParams.get('tab'));

  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Article | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const tabRefs = useRef<Record<ArticleStatus, HTMLButtonElement | null>>({
    publish: null,
    draft: null,
    thrash: null,
  });
  const [indicator, setIndicator] = useState<{ left: number; width: number }>({ left: 0, width: 0 });
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((next: ToastState) => {
    setToast(next);
    if (toastTimer.current !== null) {
      window.clearTimeout(toastTimer.current);
    }
    toastTimer.current = window.setTimeout(() => {
      setToast(null);
      toastTimer.current = null;
    }, 5500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current !== null) {
        window.clearTimeout(toastTimer.current);
      }
    };
  }, []);

  const loadArticles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listAllArticles();
      setArticles(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load articles.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadArticles();
  }, [loadArticles]);

  const syncIndicator = useCallback(() => {
    const el = tabRefs.current[activeTab];
    if (!el) return;
    setIndicator({ left: el.offsetLeft, width: el.offsetWidth });
  }, [activeTab]);

  useLayoutEffect(() => {
    syncIndicator();
  }, [syncIndicator, articles]);

  useEffect(() => {
    window.addEventListener('resize', syncIndicator);
    return () => window.removeEventListener('resize', syncIndicator);
  }, [syncIndicator]);

  const counts: Record<ArticleStatus, number> = {
    publish: articles.filter((a) => a.status === 'publish').length,
    draft: articles.filter((a) => a.status === 'draft').length,
    thrash: articles.filter((a) => a.status === 'thrash').length,
  };

  const visible = articles.filter((a) => a.status === activeTab);
  const currentTabMeta = TABS.find((t) => t.key === activeTab) ?? TABS[0];

  function selectTab(next: ArticleStatus) {
    if (next === 'publish') {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ tab: next }, { replace: true });
    }
  }

  async function handleTrashClick(article: Article) {
    if (article.status === 'thrash') {
      setPendingDelete(article);
      return;
    }

    setBusyId(article.id);
    setError(null);
    try {
      await updateArticle(article.id, {
        title: article.title,
        content: article.content,
        category: article.category,
        status: 'thrash',
      });
      setArticles((prev) =>
        prev.map((item) => (item.id === article.id ? { ...item, status: 'thrash' } : item)),
      );
      showToast({
        message: 'Moved to Trashed.',
        undoArticle: article,
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not move article to trash.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleUndo(article: Article) {
    setToast(null);
    setBusyId(article.id);
    setError(null);
    try {
      await updateArticle(article.id, {
        title: article.title,
        content: article.content,
        category: article.category,
        status: article.status,
      });
      setArticles((prev) =>
        prev.map((item) => (item.id === article.id ? { ...item, status: article.status } : item)),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not restore article.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    const target = pendingDelete;
    setBusyId(target.id);
    setError(null);
    try {
      await deleteArticle(target.id);
      setArticles((prev) => prev.filter((item) => item.id !== target.id));
      setPendingDelete(null);
      showToast({ message: 'Article permanently deleted.' });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete article.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Layout variant="wide">
      <div className="page-header">
        <div className="page-header-copy">
          <h1 className="page-title">All Posts</h1>
        </div>
        <Link to="/new" className="btn btn--primary">
          <PlusIcon />
          Add New
        </Link>
      </div>

      {error && (
        <div className="alert-banner" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn--secondary btn--sm" onClick={() => void loadArticles()}>
            Retry
          </button>
        </div>
      )}

      <div className="panel">
        <div className="tabs" role="tablist" aria-label="Article status">
          {TABS.map((tab) => {
            const isSelected = tab.key === activeTab;
            return (
              <button
                key={tab.key}
                ref={(el) => {
                  tabRefs.current[tab.key] = el;
                }}
                type="button"
                role="tab"
                id={`tab-${tab.key}`}
                aria-selected={isSelected}
                aria-controls={`panel-${tab.key}`}
                className="tab-btn"
                onClick={() => selectTab(tab.key)}
              >
                <span>{tab.label}</span>
                <span className="tab-count">{counts[tab.key]}</span>
              </button>
            );
          })}
          <span
            className="tab-indicator"
            aria-hidden="true"
            style={{
              width: `${indicator.width}px`,
              transform: `translateX(${indicator.left}px)`,
            }}
          />
        </div>

        <section
          id={`panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`tab-${activeTab}`}
        >
          {loading ? (
            <div className="skeleton-list" aria-live="polite" aria-label="Loading articles">
              {[0, 1, 2, 3].map((row) => (
                <div key={row} className="skeleton-row">
                  <div className="skeleton-bar skeleton-bar--title" />
                  <div className="skeleton-bar skeleton-bar--cat" />
                  <div className="skeleton-bar skeleton-bar--act" />
                </div>
              ))}
            </div>
          ) : visible.length === 0 ? (
            <div className="state-block">
              <h2 className="state-title">{currentTabMeta.emptyTitle}</h2>
              <p className="state-text">{currentTabMeta.emptyBody}</p>
              {activeTab !== 'thrash' && (
                <Link to="/new" className="btn btn--primary btn--sm">
                  Write an article
                </Link>
              )}
            </div>
          ) : (
            <div className="table-wrap">
              <table className="posts-table">
                <thead>
                  <tr>
                    <th scope="col">Title</th>
                    <th scope="col" className="col-category">
                      Category
                    </th>
                    <th scope="col">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((article) => {
                    const isBusy = busyId === article.id;
                    const trashLabel =
                      article.status === 'thrash'
                        ? `Delete "${article.title}" permanently`
                        : `Move "${article.title}" to trash`;
                    return (
                      <tr key={article.id}>
                        <td>
                          <Link to={`/edit/${article.id}`} className="post-row-title">
                            {article.title}
                          </Link>
                        </td>
                        <td className="col-category">
                          <span className="badge">{article.category}</span>
                        </td>
                        <td>
                          <div className="row-actions">
                            <Link
                              to={`/edit/${article.id}`}
                              className="icon-btn"
                              aria-label={`Edit "${article.title}"`}
                              title="Edit article"
                            >
                              <EditIcon />
                            </Link>
                            <button
                              type="button"
                              className="icon-btn icon-btn--danger"
                              aria-label={trashLabel}
                              title={article.status === 'thrash' ? 'Delete permanently' : 'Move to trash'}
                              disabled={isBusy}
                              onClick={() => void handleTrashClick(article)}
                            >
                              <TrashIcon />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <span>{toast.message}</span>
          {toast.undoArticle && (
            <button
              type="button"
              className="toast-action"
              onClick={() => void handleUndo(toast.undoArticle!)}
            >
              Undo
            </button>
          )}
        </div>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete article permanently?"
        body={
          pendingDelete
            ? `“${pendingDelete.title}” will be removed from the database and cannot be recovered.`
            : ''
        }
        confirmLabel="Delete permanently"
        busy={pendingDelete !== null && busyId === pendingDelete.id}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </Layout>
  );
}
