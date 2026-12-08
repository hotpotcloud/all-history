/** 卷目缓存：库里没有就先取一次源站索引页（只取一次，随后落 catalog 表） */
import type { Book } from '@all-history/shared';
import { indexOf } from '../lib/sources/index.js';
import { catalogOf, saveCatalog, type DB } from '../lib/db.js';

const inflight = new Map<string, Promise<void>>();

export async function ensureCatalog(db: DB, book: Book): Promise<void> {
  const rows = db.prepare('SELECT COUNT(*) AS n FROM catalog WHERE book=?').get(book.slug) as { n: number };
  if (rows.n > 0) return;
  if (book.mode === 'ref') return; // 存目书不抓目录

  const running = inflight.get(book.slug);
  if (running) return running;

  const task = (async () => {
    const list = await indexOf(book);
    const clean = list.map((x, i) => ({ no: x.no ?? i + 1, title: x.title ?? '', url: x.url }));
    saveCatalog(db, book.slug, clean);
  })().finally(() => inflight.delete(book.slug));

  inflight.set(book.slug, task);
  return task;
}

export { catalogOf };