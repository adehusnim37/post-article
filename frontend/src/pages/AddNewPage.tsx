import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, createArticle } from '../api/articles';
import { ArticleForm } from '../components/ArticleForm';
import { ArrowLeftIcon } from '../components/Icons';
import { Layout } from '../components/Layout';
import type { ArticleInput, ArticleStatus, FieldErrors } from '../types/article';

export function AddNewPage() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState<ArticleStatus | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [serverFieldErrors, setServerFieldErrors] = useState<FieldErrors | undefined>();

  async function handleSubmit(input: ArticleInput) {
    setSubmitting(input.status);
    setServerError(null);
    setServerFieldErrors(undefined);

    try {
      await createArticle(input);
      navigate(input.status === 'draft' ? '/?tab=draft' : '/');
    } catch (err) {
      if (err instanceof ApiError) {
        setServerFieldErrors(err.fieldErrors);
        setServerError(err.fieldErrors ? 'Please fix the highlighted fields.' : err.message);
      } else {
        setServerError('Could not save the article. Please try again.');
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
          <h1 className="page-title">Add New</h1>
        </div>
      </div>

      <div className="panel panel--padded">
        <ArticleForm
          submitting={submitting}
          serverError={serverError}
          serverFieldErrors={serverFieldErrors}
          onSubmit={(input) => void handleSubmit(input)}
        />
      </div>
    </Layout>
  );
}
