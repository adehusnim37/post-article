import { useState } from 'react';
import type { ArticleInput, ArticleStatus, FieldErrors } from '../types/article';

interface ArticleFormProps {
  initialValues?: {
    title: string;
    content: string;
    category: string;
  };
  currentStatusLabel?: string;
  submitting: ArticleStatus | null;
  serverError: string | null;
  serverFieldErrors?: FieldErrors;
  onSubmit: (input: ArticleInput) => void;
}

const MIN_TITLE = 20;
const MAX_TITLE = 200;
const MIN_CONTENT = 200;
const MIN_CATEGORY = 3;
const MAX_CATEGORY = 100;

function validateLocal(title: string, content: string, category: string): FieldErrors {
  const errors: FieldErrors = {};
  const t = title.trim();
  const c = content.trim();
  const cat = category.trim();

  if (t.length === 0) errors.title = 'Title is required.';
  else if (t.length < MIN_TITLE) errors.title = `Title must be at least ${MIN_TITLE} characters.`;
  else if (t.length > MAX_TITLE) errors.title = `Title must be at most ${MAX_TITLE} characters.`;

  if (c.length === 0) errors.content = 'Content is required.';
  else if (c.length < MIN_CONTENT) errors.content = `Content must be at least ${MIN_CONTENT} characters.`;

  if (cat.length === 0) errors.category = 'Category is required.';
  else if (cat.length < MIN_CATEGORY) errors.category = `Category must be at least ${MIN_CATEGORY} characters.`;
  else if (cat.length > MAX_CATEGORY) errors.category = `Category must be at most ${MAX_CATEGORY} characters.`;

  return errors;
}

export function ArticleForm({
  initialValues,
  currentStatusLabel,
  submitting,
  serverError,
  serverFieldErrors,
  onSubmit,
}: ArticleFormProps) {
  const [title, setTitle] = useState(initialValues?.title ?? '');
  const [content, setContent] = useState(initialValues?.content ?? '');
  const [category, setCategory] = useState(initialValues?.category ?? '');
  const [touched, setTouched] = useState<{ title?: boolean; content?: boolean; category?: boolean }>({});
  const [submittedOnce, setSubmittedOnce] = useState(false);

  const localErrors = validateLocal(title, content, category);
  const titleError = (submittedOnce || touched.title) ? localErrors.title ?? serverFieldErrors?.title : serverFieldErrors?.title;
  const categoryError =
    (submittedOnce || touched.category) ? localErrors.category ?? serverFieldErrors?.category : serverFieldErrors?.category;
  const contentError =
    (submittedOnce || touched.content) ? localErrors.content ?? serverFieldErrors?.content : serverFieldErrors?.content;

  const titleLen = title.trim().length;
  const categoryLen = category.trim().length;
  const contentLen = content.trim().length;

  function handleAction(status: 'publish' | 'draft') {
    setSubmittedOnce(true);
    const errors = validateLocal(title, content, category);
    if (Object.keys(errors).length > 0) {
      return;
    }
    onSubmit({
      title: title.trim(),
      content: content.trim(),
      category: category.trim(),
      status,
    });
  }

  return (
    <form
      className="article-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
      }}
    >
      {serverError && (
        <div className="alert-banner" role="alert">
          <span>{serverError}</span>
        </div>
      )}

      <div className="field">
        <div className="field-head">
          <label htmlFor="article-title" className="field-label">
            Title
          </label>
          <span
            className={`field-meter${titleError ? ' is-invalid' : titleLen >= MIN_TITLE ? ' is-met' : ''}`}
          >
            {titleLen} / {MIN_TITLE} min
          </span>
        </div>
        <input
          id="article-title"
          type="text"
          className={`input input--title${titleError ? ' is-invalid' : ''}`}
          placeholder="Write a clear, specific headline"
          value={title}
          maxLength={MAX_TITLE}
          onChange={(event) => setTitle(event.target.value)}
          onBlur={() => setTouched((prev) => ({ ...prev, title: true }))}
          aria-invalid={Boolean(titleError)}
          aria-describedby={titleError ? 'title-error' : undefined}
        />
        {titleError && (
          <p id="title-error" className="field-error">
            {titleError}
          </p>
        )}
      </div>

      <div className="field">
        <div className="field-head">
          <label htmlFor="article-category" className="field-label">
            Category
          </label>
          <span
            className={`field-meter${categoryError ? ' is-invalid' : categoryLen >= MIN_CATEGORY ? ' is-met' : ''}`}
          >
            {categoryLen} / {MIN_CATEGORY} min
          </span>
        </div>
        <input
          id="article-category"
          type="text"
          className={`input${categoryError ? ' is-invalid' : ''}`}
          placeholder="e.g. Engineering, Design, Database"
          value={category}
          maxLength={MAX_CATEGORY}
          onChange={(event) => setCategory(event.target.value)}
          onBlur={() => setTouched((prev) => ({ ...prev, category: true }))}
          aria-invalid={Boolean(categoryError)}
          aria-describedby={categoryError ? 'category-error' : undefined}
        />
        {categoryError && (
          <p id="category-error" className="field-error">
            {categoryError}
          </p>
        )}
      </div>

      <div className="field">
        <div className="field-head">
          <label htmlFor="article-content" className="field-label">
            Content
          </label>
          <span
            className={`field-meter${contentError ? ' is-invalid' : contentLen >= MIN_CONTENT ? ' is-met' : ''}`}
          >
            {contentLen} / {MIN_CONTENT} min
          </span>
        </div>
        <textarea
          id="article-content"
          className={`textarea textarea--content${contentError ? ' is-invalid' : ''}`}
          placeholder="Draft the full article here. Separate paragraphs with a blank line."
          value={content}
          onChange={(event) => setContent(event.target.value)}
          onBlur={() => setTouched((prev) => ({ ...prev, content: true }))}
          aria-invalid={Boolean(contentError)}
          aria-describedby={contentError ? 'content-error' : undefined}
        />
        {contentError && (
          <p id="content-error" className="field-error">
            {contentError}
          </p>
        )}
      </div>

      <div className="form-actions">
        <button
          type="button"
          className="btn btn--primary"
          disabled={submitting !== null}
          onClick={() => handleAction('publish')}
        >
          {submitting === 'publish' ? 'Publishing…' : 'Publish'}
        </button>
        <button
          type="button"
          className="btn btn--secondary"
          disabled={submitting !== null}
          onClick={() => handleAction('draft')}
        >
          {submitting === 'draft' ? 'Saving draft…' : 'Draft'}
        </button>
        {currentStatusLabel && <span className="form-status-note">Currently: {currentStatusLabel}</span>}
      </div>
    </form>
  );
}
