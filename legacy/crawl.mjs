// 批量抓取：把 zggdwx 正文抓进本地 SQLite（可断点续爬）。
//   node crawl.mjs --book songshi --from 1 --to 30
//   node crawl.mjs --all                 # 24 部全量，已入库自动跳过
//   node crawl.mjs --all --force         # 强制重抓
// 提示：站点不必先全量抓完——后端在首次打开某一卷时会按需取回并落库。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { open, upsertBook, hasJuan, saveJuan, saveCatalog, ROOT } from './lib/db.mjs';
import { indexOf, fetchJuan } from './lib/source.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const BOOKS = JSON.parse(fs.readFileSync(path.join(here, 'books.json'), 'utf8'));

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const flag = k => argv.includes(k);

const ALL = flag('--all');
const FORCE = flag('--force');
const CAT = arg('--cat', null);
const ONLY = arg('--book', (ALL || CAT) ? null : 'songshi');
const FROM = parseInt(arg('--from', '1'), 10);
const TO = parseInt(arg('--to', '99999'), 10);

const sleep = ms => new Promise(r => setTimeout(r, ms));
const jitter = () => sleep(320 + Math.floor(Math.random() * 380));

(async () => {
  const db = open();
  const targets = (ALL ? BOOKS : CAT ? BOOKS.filter(b => b.cat === CAT) : BOOKS.filter(b => b.slug === ONLY))
    .filter(b => b.mode !== 'ref');
  if (!targets.length) { console.log('未找到书目：' + ONLY); process.exit(1); }

  let done = 0, skip = 0, fail = 0;
  for (const b of targets) {
    upsertBook(db, b);
    const idx = await indexOf(b);
    saveCatalog(db, b.slug, idx);
    const todo = idx.filter(j => j.no >= (ALL ? 1 : FROM) && j.no <= (ALL ? 99999 : TO));
    console.log(`\n== ${b.name}（${b.slug}/${b.src}）索引 ${idx.length} 卷，本次处理 ${todo.length} 卷 ==`);

    for (const j of todo) {
      if (!FORCE && hasJuan(db, b.slug, j.no)) { skip++; continue; }
      try {
        const r = await fetchJuan(b, j);
        if (!r) { fail++; console.log(`  ! 卷${j.no} 空内容`); continue; }
        saveJuan(db, b.slug, j.no, r.title, r.paras, r.source);
        done++;
        const chars = r.paras.reduce((a, s) => a + s.length, 0);
        console.log(`  [${j.no}/${idx.length}] ${r.title}  ${chars}字 ${r.paras.length}段`);
      } catch (e) {
        fail++;
        console.log(`  ! 卷${j.no} 失败: ${e.message}`);
      }
      await jitter();
    }
    console.log(`${b.name}：新增 ${done} / 跳过 ${skip} / 失败 ${fail}`);
  }

  const st = db.prepare('SELECT (SELECT COUNT(*) FROM juan) a, (SELECT COUNT(*) FROM block) b, (SELECT COALESCE(SUM(chars),0) FROM juan) c').get();
  console.log(`\n合计：本次入库 ${done} 卷，跳过 ${skip}，失败 ${fail}`);
  console.log(`库内 ${st.a} 卷 / ${st.b} 段 / ${st.c} 字 → ${path.join(ROOT, 'data', 'ershisi.db')}`);
  db.close();
})();