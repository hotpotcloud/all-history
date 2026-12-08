/** 后端 API 客户端：所有数据都走 /api，前端不内嵌任何书目 */
import type { Book, BookDetail, JuanText, SearchHit, Stats } from '@all-history/shared';

const base = '/api';

async function j<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(base + path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) }
  });
  if (!res.ok) {
    let msg = `${res.status} ${res.statusText}`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body?.error) msg = body.error;
    } catch {
      /* 保留状态码 */
    }
    throw new Error(msg);
  }
  return (await res.json()) as T;
}

export interface BooksPayload {
  books: Book[];
  stats: Stats;
}

export const api = {
  books: () => j<BooksPayload>('/books'),
  book: (slug: string) => j<BookDetail>(`/books/${slug}`),
  juan: (slug: string, no: number) => j<JuanText>(`/books/${slug}/juan/${no}`),
  search: (q: string, limit = 24) =>
    j<{ hits: SearchHit[]; took: number }>(`/search?q=${encodeURIComponent(q)}&limit=${limit}`),
  stats: () => j<Stats>('/stats')
};

export async function ping(): Promise<boolean> {
  try {
    await j<Stats>('/stats');
    return true;
  } catch {
    return false;
  }
}