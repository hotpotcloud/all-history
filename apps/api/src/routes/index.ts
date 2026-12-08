import type { FastifyInstance } from 'fastify';
import type { Book, BookDetail, JuanText } from '@all-history/shared';
import { shelfSort, juanLabel, shortTitle } from '@all-history/shared';
import { BOOKS, bookOf } from '../config.js';
import {
  bookStats, catalogOf, blocksOf, saveJuan, search, statsOf, hasJuan, type DB
} from '../lib/db.js';
import { ensureCatalog } from '../lib/catalog.js';
import { fetchJuan } from '../lib/sources/index.js';

export function registerRoutes(app: FastifyInstance, db: DB): void {
  /** 全部书目 + 库况（书架一次拿全） */
  app.get('/api/books', async () => {
    const rows = bookStats(db) as unknown as Book[];
    const books = rows
      .map((r) => {
        const meta = bookOf(r.slug);
        return meta
          ? { ...r, name: meta.name, cat: meta.cat, dyn: meta.dyn, juan: meta.juan, ord: meta.ord, era: meta.era }
          : r;
      })
      .sort(shelfSort);
    return { books, stats: statsOf(db) };
  });

  /** 单部：元数据 + 全书卷目（必要时向源站取一次索引） */
  app.get<{ Params: { slug: string } }>('/api/books/:slug', async (req, reply) => {
    const book = bookOf(req.params.slug);
    if (!book) return reply.code(404).send({ error: '书不存在', slug: req.params.slug });

    await ensureCatalog(db, book);
    const list = catalogOf(db, book.slug);
    const detail: BookDetail = {
      ...book,
      done: list.filter((x) => x.has).length,
      chars: list.reduce((a, x) => a + x.chars, 0),
      juanList: list.map((x) => ({ ...x, title: x.title || juanLabel(x.no) }))
    };
    return detail;
  });

  /** 单卷正文：库里有直接给，没有则按需取回并落库 */
  app.get<{ Params: { slug: string; no: string } }>('/api/books/:slug/juan/:no', async (req, reply) => {
    const book = bookOf(req.params.slug);
    if (!book) return reply.code(404).send({ error: '书不存在' });
    const no = Number(req.params.no);
    if (!Number.isInteger(no) || no < 1) return reply.code(400).send({ error: '卷次非法' });
    if (book.mode === 'ref') return reply.code(409).send({ error: '本书仅存目，未录正文' });

    let juanId = hasJuan(db, book.slug, no);
    let title = db.prepare('SELECT title FROM juan WHERE book=? AND no=?').get(book.slug, no) as
      | { title: string }
      | undefined;

    if (!juanId) {
      await ensureCatalog(db, book);
      const entry = db
        .prepare('SELECT no,title,url FROM catalog WHERE book=? AND no=?')
        .get(book.slug, no) as { no: number; title: string; url: string } | undefined;
      if (!entry) return reply.code(404).send({ error: '目录中没有这一卷', book: book.slug, no });

      const r = await fetchJuan(book, entry);
      if (!r) return reply.code(502).send({ error: '源站暂未取到正文，可稍后重试', book: book.slug, no });

      juanId = saveJuan(db, book.slug, no, r.title || entry.title, r.paras, r.source);
      title = { title: r.title || entry.title };
    }

    const paras = blocksOf(db, juanId);
    const payload: JuanText = {
      book: book.slug,
      name: book.name,
      author: book.author,
      era: book.era,
      no,
      title: shortTitle(title?.title, book.name) || juanLabel(no),
      kind: '',
      chars: paras.reduce((a, s) => a + s.length, 0),
      paras
    };
    return payload;
  });

  /** 全文检索 */
  app.get<{ Querystring: { q?: string; limit?: string } }>('/api/search', async (req) => {
    const t0 = Date.now();
    const q = (req.query.q ?? '').trim();
    const limit = Math.min(200, Math.max(1, Number(req.query.limit ?? 40)));
    if (!q) return { q, total: 0, took: 0, hits: [] };
    const hits = search(db, q, limit);
    return { q, total: hits.length, took: Date.now() - t0, hits };
  });

  /** 库内总量 */
  app.get('/api/stats', async () => statsOf(db));

  app.get('/api/health', async () => ({ ok: true, at: Date.now() }));
}