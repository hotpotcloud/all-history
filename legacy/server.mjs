// 后端：零依赖 Node http 服务（Node 22+）。静态站 + JSON API。
//   node server.mjs         → http://127.0.0.1:8787
// 外部源只在两处出现：crawl.mjs 批量抓取、本服务「按需取卷」时补齐并落库。
// 前端永远只调本服务的 /api/*，不直连第三方。
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { open, upsertBook, saveJuan, saveCatalog, catalogOf, search, ROOT } from './lib/db.mjs';
import { indexOf, fetchJuan } from './lib/source.mjs';

const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '127.0.0.1';
const db = open();
const BOOKS = JSON.parse(fs.readFileSync(path.join(ROOT, 'books.json'), 'utf8'));
for (const b of BOOKS) upsertBook(db, b);   // 24 部书目先登记，未抓取的 done=0

const bookOf = slug => BOOKS.find(b => b.slug === slug);

// 卷目：库里没有就先取一次索引页（1 次请求），铺满全书卷目
const ensuring = new Map();
async function ensureCatalog(book) {
  const slug = book.slug;
  const rows = db.prepare('SELECT COUNT(*) n FROM catalog WHERE book=?').get(slug);
  if (rows.n > 0) return;
  if (book.mode === 'ref') return;                 // 存目书不抓目录
  if (ensuring.has(slug)) return ensuring.get(slug);
  const p = (async () => {
    const idx = await indexOf(book);
    saveCatalog(db, slug, idx);
  })().finally(() => ensuring.delete(slug));
  ensuring.set(slug, p);
  return p;
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2', '.ico': 'image/x-icon'
};

const json = (res, code, obj) => {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(body);
};

function bookStats() {
  // 书目元数据以 books.json 为准（ord/cat/dyn），库里的同名字段仅作备份，
  // 这样即便抓取进程用了旧版书目，也不会把部类写乱。
  const meta = new Map(BOOKS.map(b => [b.slug, b]));
  const rows = db.prepare(`
    SELECT b.slug, b.name, b.author, b.era, b.juan_total AS juanTotal, b.ord, b.dyn, b.cat,
           (SELECT COUNT(*) FROM juan j WHERE j.book=b.slug) AS done,
           (SELECT COALESCE(SUM(j.chars),0) FROM juan j WHERE j.book=b.slug) AS chars
    FROM books b`).all();
  return rows.map(r => {
    const m = meta.get(r.slug) || {};
    return {
      ...r, ord: m.ord ?? r.ord, dyn: m.dyn ?? r.dyn, cat: m.cat ?? r.cat,
      juanTotal: m.juan ?? r.juanTotal,
      src: m.src || 'zgg', mode: m.mode || 'full', note: m.note || ''
    };
  }).sort((a, b) => (a.ord || 999) - (b.ord || 999));
}

const routes = [
  [/^\/api\/books$/, () => bookStats()],

  // 卷目：catalog（全书卷题）+ 是否已入库
  [/^\/api\/books\/([a-z0-9_]+)$/, async (m) => {
    const slug = m[1];
    const b = bookStats().find(x => x.slug === slug);
    if (!b) return null;
    const book = bookOf(slug);
    await ensureCatalog(book);
    return { ...b, juan: catalogOf(db, slug) };
  }],

  // 单卷：库里有直接给；没有则按需向源站取回、落库、再返回
  [/^\/api\/juan\/([a-z0-9_]+)\/(\d+)$/, async (m) => {
    const slug = m[1], no = +m[2];
    const b = bookOf(slug);
    if (!b) return null;
    let j = db.prepare('SELECT id,no,title,kind,chars FROM juan WHERE book=? AND no=?').get(slug, no);

    if (!j) {
      await ensureCatalog(b);
      const entry = db.prepare('SELECT no,title,url FROM catalog WHERE book=? AND no=?').get(slug, no);
      if (!entry) return null;
      const r = await fetchJuan(b, entry);
      if (!r) return null;
      saveJuan(db, slug, no, r.title, r.paras, r.source);
      j = db.prepare('SELECT id,no,title,kind,chars FROM juan WHERE book=? AND no=?').get(slug, no);
    }
    const blocks = db.prepare('SELECT ord,text FROM block WHERE juan_id=? ORDER BY ord').all(j.id);
    return {
      book: slug, name: b.name, author: b.author, era: b.era,
      no: j.no, title: j.title, kind: j.kind, chars: j.chars,
      paras: blocks.map(x => x.text)
    };
  }],

  [/^\/api\/search$/, (m, url) => {
    const q = (url.searchParams.get('q') || '').trim();
    const limit = Math.min(200, Math.max(1, +(url.searchParams.get('limit') || 40)));
    if (!q) return { q, total: 0, hits: [] };
    const hits = search(db, q, limit);
    return { q, total: hits.length, hits };
  }],

  [/^\/api\/stats$/, () => db.prepare(`SELECT
      (SELECT COUNT(*) FROM books)   AS books,
      (SELECT COUNT(*) FROM catalog) AS catalogued,
      (SELECT COUNT(*) FROM juan)    AS juan,
      (SELECT COUNT(*) FROM block)   AS blocks,
      (SELECT COALESCE(SUM(chars),0) FROM juan) AS chars`).get()
  ]
];

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const p = decodeURIComponent(url.pathname);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' });
    return res.end();
  }

  if (p.startsWith('/api/')) {
    for (const [re, fn] of routes) {
      const m = p.match(re);
      if (!m) continue;
      try {
        const out = await fn(m, url);
        if (out === null) return json(res, 404, { error: 'not found', path: p });
        return json(res, 200, out);
      } catch (e) {
        console.error('[api]', p, e.message);
        return json(res, 502, { error: String(e.message || e) });
      }
    }
    return json(res, 404, { error: 'no such api', path: p });
  }

  // 静态文件（限工作目录、白名单后缀）
  const rel = p === '/' ? '/index.html' : p;
  const file = path.join(ROOT, path.normalize(rel).replace(/^(\.\.[\\/])+/, ''));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end('forbidden'); }
  const ext = path.extname(file).toLowerCase();
  if (!MIME[ext] || file.includes(path.sep + 'data' + path.sep)) { res.writeHead(404); return res.end('not found'); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': MIME[ext], 'Content-Length': buf.length, 'Cache-Control': 'no-cache' });
    res.end(buf);
  });
});

server.listen(PORT, HOST, () => {
  const s = db.prepare('SELECT (SELECT COUNT(*) FROM juan) a,(SELECT COUNT(*) FROM block) b').get();
  console.log(`二十四史阅读站  http://${HOST}:${PORT}`);
  console.log(`库内 ${s.a} 卷 / ${s.b} 段  →  ${path.join(ROOT, 'data', 'ershisi.db')}`);
});