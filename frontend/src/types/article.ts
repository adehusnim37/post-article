export type ArticleStatus = 'publish' | 'draft' | 'thrash';

export interface Article {
  id: number;
  title: string;
  content: string;
  category: string;
  status: ArticleStatus;
  created_date: string;
  updated_date: string;
}

export interface ArticleInput {
  title: string;
  content: string;
  category: string;
  status: ArticleStatus;
}

export type FieldErrors = Partial<Record<'title' | 'content' | 'category' | 'status', string>>;
