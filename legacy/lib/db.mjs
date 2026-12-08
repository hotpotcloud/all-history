// SQLite 访问层：Node 22 内置 node:sqlite，无需安装任何依赖。
// 数据库文件：data/ershisi.db（DBeaver / Navicat / dbx 均可直接打开）
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '..');
export const DBDIR = path.join(ROOT, 'data');
export const DBFILE = path.join(DBDIR, 'ershisi.db');

export function open() {
  fs.mkdirSync(DBDIR, { recursive: true });
  const db = new DatabaseSync(DBFILE);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;

    CREATE TABLE IF NOT EXISTS books (
      slug       TEXT PRIMARY KEY,
      name       TEXT NOT NULL,
      author     TEXT,
      era        TEXT,
      juan_total INTEGER
    );

    CREATE TABLE IF NOT EXISTS juan (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      book       TEXT NOT NULL,
      no         INTEGER NOT NULL,
      title      TEXT,
      kind       TEXT,
      chars      INTEGER,
      source     TEXT,
      fetched_at INTEGER,
      UNIQUE(book, no)
    );

    CREATE TABLE IF NOT EXISTS block (
      id      INTEGER PRIMARY KEY AUTOINCREMENT,
      juan_id INTEGER NOT NULL,
      ord     INTEGER NOT NULL,
      text    TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_block_juan ON block(juan_id, ord);
    CREATE INDEX IF NOT EXISTS idx_juan_book  ON juan(book, no);

    CREATE TABLE IF NOT EXISTS catalog (
      book  TEXT NOT NULL,
      no    INTEGER NOT NULL,
      title TEXT,
      url   TEXT,
      PRIMARY KEY(book, no)
    );
  `);
  // 旧库补列：朝代序号、所记时段、部类
  try { db.exec('ALTER TABLE books ADD COLUMN ord INTEGER'); } catch (e) {}
  try { db.exec('ALTER TABLE books ADD COLUMN dyn TEXT'); } catch (e) {}
  try { db.exec('ALTER TABLE books ADD COLUMN cat TEXT'); } catch (e) {}
  return db;
}

export function saveCatalog(db, book, list) {
  const st = db.prepare(`INSERT INTO catalog(book,no,title,url) VALUES(?,?,?,?)
    ON CONFLICT(book,no) DO UPDATE SET title=excluded.title, url=excluded.url`);
  for (const x of list) st.run(book, x.no, x.title || '', x.url);
}

export function catalogOf(db, book) {
  return db.prepare(`SELECT c.no, c.title,
      CASE WHEN j.id IS NULL THEN 0 ELSE 1 END AS has,
      COALESCE(j.chars,0) AS chars
    FROM catalog c LEFT JOIN juan j ON j.book=c.book AND j.no=c.no
    WHERE c.book=? ORDER BY c.no`).all(book);
}

export function upsertBook(db, b) {
  db.prepare(`INSERT INTO books(slug,name,author,era,juan_total,ord,dyn,cat) VALUES(?,?,?,?,?,?,?,?)
    ON CONFLICT(slug) DO UPDATE SET name=excluded.name, author=excluded.author,
      era=excluded.era, juan_total=excluded.juan_total,
      ord=excluded.ord, dyn=excluded.dyn, cat=excluded.cat`)
    .run(b.slug, b.name, b.author, b.era, b.juan, b.ord || 99, b.dyn || '', b.cat || '正史');
}

export function hasJuan(db, book, no) {
  const r = db.prepare('SELECT id FROM juan WHERE book=? AND no=?').get(book, no);
  return r ? r.id : 0;
}

export function saveJuan(db, book, no, title, paras, source) {
  const chars = paras.reduce((a, s) => a + s.length, 0);
  const tx = db.prepare(`INSERT INTO juan(book,no,title,kind,chars,source,fetched_at)
    VALUES(?,?,?,?,?,?,?)
    ON CONFLICT(book,no) DO UPDATE SET title=excluded.title, chars=excluded.chars,
      source=excluded.source, fetched_at=excluded.fetched_at`);
  tx.run(book, no, title, kindOf(title), chars, source, Date.now());
  const row = db.prepare('SELECT id FROM juan WHERE book=? AND no=?').get(book, no);
  db.prepare('DELETE FROM block WHERE juan_id=?').run(row.id);
  const ins = db.prepare('INSERT INTO block(juan_id,ord,text) VALUES(?,?,?)');
  paras.forEach((p, i) => ins.run(row.id, i, p));
  return row.id;
}

// 从卷题里判断类目：本纪 / 志 / 表 / 列传 / 载记
export function kindOf(title) {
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

// 轻量检索：LIKE 扫描。3222 卷规模下响应在百毫秒量级，够用且不依赖 FTS5。
export function search(db, q, limit = 40) {
  const like = '%' + q.replace(/[%_]/g, '') + '%';
  const rows = db.prepare(`
    SELECT j.book, j.no, j.title, b.ord, b.text, bk.name AS bookname
    FROM block b
    JOIN juan j ON j.id = b.juan_id
    JOIN books bk ON bk.slug = j.book
    WHERE b.text LIKE ?
    LIMIT ?`).all(like, limit);
  return rows.map(r => {
    const at = r.text.indexOf(q);
    const s = Math.max(0, at - 18), e = Math.min(r.text.length, at + q.length + 24);
    return {
      book: r.book, bookname: r.bookname, juan: r.no, title: r.title, para: r.ord,
      snippet: (s > 0 ? '…' : '') + r.text.slice(s, e) + (e < r.text.length ? '…' : '')
    };
  });
}