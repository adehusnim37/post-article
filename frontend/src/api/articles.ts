import type { Article, ArticleInput, FieldErrors } from '../types/article';

export const API_BASE_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8080').replace(/\/+$/, '');

export class ApiError extends Error {
  status: number;
  fieldErrors?: FieldErrors;

  constructor(message: string, status: number, fieldErrors?: FieldErrors) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers,
      },
    });
  } catch {
    throw new ApiError(
      `Could not connect to the article API at ${API_BASE_URL}. Make sure the backend server is running.`,
      0,
    );
  }

  const text = await response.text();
  const data = text ? safeJsonParse(text) : null;

  if (!response.ok) {
    const record = data && typeof data === 'object' ? (data as Record<string, unknown>) : null;
    const message =
      record && typeof record.error === 'string' && record.error.length > 0
        ? record.error
        : `Request failed with status ${response.status}`;
    const fieldErrors =
      record && record.errors && typeof record.errors === 'object'
        ? (record.errors as FieldErrors)
        : undefined;
    throw new ApiError(message, response.status, fieldErrors);
  }

  return data as T;
}

function safeJsonParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function listArticlesPage(limit: number, offset: number): Promise<Article[]> {
  return request<Article[]>(`/article/${limit}/${offset}`);
}

/**
 * Fetches every article using the backend's paginated `/article/<limit>/<offset>` endpoint.
 */
export async function listAllArticles(): Promise<Article[]> {
  const pageSize = 100;
  const collected: Article[] = [];
  let offset = 0;

  while (true) {
    const batch = await listArticlesPage(pageSize, offset);
    collected.push(...batch);
    if (batch.length < pageSize) {
      break;
    }
    offset += pageSize;
  }

  return collected;
}

export async function getArticle(id: number): Promise<Article> {
  return request<Article>(`/article/${id}`);
}

export async function createArticle(input: ArticleInput): Promise<void> {
  await request<Record<string, never>>('/article/', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updateArticle(id: number, input: ArticleInput): Promise<void> {
  await request<Record<string, never>>(`/article/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export async function deleteArticle(id: number): Promise<void> {
  await request<Record<string, never>>(`/article/${id}`, {
    method: 'DELETE',
  });
}
