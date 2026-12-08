/** SQLite 访问层：Node 22 内置 node:sqlite，零原生依赖。 */
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import { DATA_DIR, DB_FILE } from '../config.js';
import type { Book, CatalogEntry, SearchHit } from '@all-history/shared';

export type DB = DatabaseSync;

export function open(): DB {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_FILE);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS books (
      slug TEXT PRIMARY KEY, name TEXT NOT NULL, author TEXT, era TEXT, juan_total INTEGER
    );
    CREATE TABLE IF NOT EXISTS juan (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      book TEXT NOT NULL, no INTEGER NOT NULL, title TEXT, kind TEXT,
      chars INTEGER, source TEXT, fetched_at INTEGER, UNIQUE(book, no)
    );
    CREATE TABLE IF NOT EXISTS block (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      juan_id INTEGER NOT NULL, ord INTEGER NOT NULL, text TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_block_juan ON block(juan_id, ord);
    CREATE INDEX IF NOT EXISTS idx_juan_book  ON juan(book, no);
    CREATE TABLE IF NOT EXISTS catalog (
      book TEXT NOT NULL, no INTEGER NOT NULL, title TEXT, url TEXT, PRIMARY KEY(book, no)
    );
  `);
  for (const col of ['ord INTEGER', 'dyn TEXT', 'cat TEXT', 'src TEXT', 'mode TEXT']) {
    try { db.exec(`ALTER TABLE books ADD COLUMN ${col}`); } catch { /* 已存在 */ }
  }
  return db;
}

export function upsertBook(db: DB, b: Book): void {
  db.prepare(
    `INSERT INTO books(slug,name,author,era,juan_total,ord,dyn,cat,src,mode) VALUES(?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT(slug) DO UPDATE SET name=excluded.name, author=excluded.author, era=excluded.era,
       juan_total=excluded.juan_total, ord=excluded.ord, dyn=excluded.dyn, cat=excluded.cat,
       src=excluded.src, mode=excluded.mode`
  ).run(b.slug, b.name, b.author, b.era, b.juan, b.ord ?? 99, b.dyn ?? '', b.cat ?? '正史', b.src ?? 'zgg', b.mode ?? 'full');
}

export function saveCatalog(db: DB, book: string, list: Array<{ no: number; title: string; url: string }>): void {
  const st = db.prepare(
    `INSERT INTO catalog(book,no,title,url) VALUES(?,?,?,?)
     ON CONFLICT(book,no) DO UPDATE SET title=excluded.title, url=excluded.url`
  );
  db.exec('BEGIN');
  try {
    for (const x of list) st.run(book, x.no, x.title ?? '', x.url);
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

export function catalogOf(db: DB, book: string): CatalogEntry[] {
  return db
    .prepare(
      `SELECT c.no, c.title,
              CASE WHEN j.id IS NULL THEN 0 ELSE 1 END AS has,
              COALESCE(j.chars,0) AS chars
       FROM catalog c LEFT JOIN juan j ON j.book=c.book AND j.no=c.no
       WHERE c.book=? ORDER BY c.no`
    )
    .all(book) as unknown as CatalogEntry[];
}

export function hasJuan(db: DB, book: string, no: number): number {
  const r = db.prepare('SELECT id FROM juan WHERE book=? AND no=?').get(book, no) as { id?: number } | undefined;
  return r?.id ?? 0;
}

export function kindOf(title: string | undefined): string {
  if (!title) return '';
  const t = title.replace(/\s+/g, '');
  if (/^本纪|^帝纪|^纪/.test(t)) return '本纪';
  if (/^志/.test(t)) return '志';
  if (/^表/.test(t)) return '表';
  if (/^列传|^传/.test(t)) return '列传';
  if (/^载记/.test(t)) return '载记';
  if (/^书/.test(t)) return '书';
  return '';
}

export function saveJuan(
  db: DB, book: string, no: number, title: string, paras: string[], source: string
): number {
  const chars = paras.reduce((a, s) => a + s.length, 0);
  db.prepare(
    `INSERT INTO juan(book,no,title,kind,chars,source,fetched_at) VALUES(?,?,?,?,?,?,?)
     ON CONFLICT(book,no) DO UPDATE SET title=excluded.title, chars=excluded.chars,
       source=excluded.source, fetched_at=excluded.fetched_at`
  ).run(book, no, title, kindOf(title), chars, source, Date.now());

  const row = db.prepare('SELECT id FROM juan WHERE book=? AND no=?').get(book, no) as { id: number };
  db.prepare('DELETE FROM block WHERE juan_id=?').run(row.id);
  const ins = db.prepare('INSERT INTO block(juan_id,ord,text) VALUES(?,?,?)');
  db.exec('BEGIN');
  try {
    paras.forEach((p, i) => ins.run(row.id, i, p));
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  return row.id;
}

export function blocksOf(db: DB, juanId: number): string[] {
  const rows = db.prepare('SELECT text FROM block WHERE juan_id=? ORDER BY ord').all(juanId) as Array<{ text: string }>;
  return rows.map((r) => r.text);
}

/** 轻量检索：LIKE 扫描，万卷规模足以支撑，免 FTS 依赖 */
export function search(db: DB, q: string, limit = 40): SearchHit[] {
  const like = '%' + q.replace(/[%_]/g, '') + '%';
  const rows = db
    .prepare(
      `SELECT j.book, j.no, j.title, b.ord, b.text, bk.name AS bookname
       FROM block b JOIN juan j ON j.id=b.juan_id JOIN books bk ON bk.slug=j.book
       WHERE b.text LIKE ? LIMIT ?`
    )
    .all(like, limit) as unknown as Array<{
      book: string; no: number; title: string; ord: number; text: string; bookname: string;
    }>;

  return rows.map((r) => {
    const at = r.text.indexOf(q);
    const s = Math.max(0, at - 18);
    const e = Math.min(r.text.length, at + q.length + 24);
    return {
      book: r.book, bookname: r.bookname, juan: r.no, title: r.title,
      para: r.ord, snippet: (s > 0 ? '…' : '') + r.text.slice(s, e) + (e < r.text.length ? '…' : '')
    };
  });
}

export function statsOf(db: DB) {
  return db.prepare(
    `SELECT (SELECT COUNT(*) FROM books) books,
            (SELECT COUNT(*) FROM catalog) catalogued,
            (SELECT COUNT(*) FROM juan) juan,
            (SELECT COUNT(*) FROM block) blocks,
            (SELECT COALESCE(SUM(chars),0) FROM juan) chars`
  ).get() as unknown as { books: number; catalogued: number; juan: number; blocks: number; chars: number };
}

/** 书目 + 入库进度 */
export function bookStats(db: DB) {
  return db.prepare(
    `SELECT b.slug, b.name, b.author, b.era, b.juan_total AS juan, b.ord, b.dyn, b.cat, b.src,
            COALESCE(b.mode,'full') AS mode,
            (SELECT COUNT(*) FROM juan j WHERE j.book=b.slug) AS done,
            (SELECT COALESCE(SUM(j.chars),0) FROM juan j WHERE j.book=b.slug) AS chars
     FROM books b`
  ).all() as unknown as Array<Book & { done: number; chars: number }>;
}