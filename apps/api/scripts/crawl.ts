/**
 * 批量抓取（断点续爬）
 *   npm run crawl -w @all-history/api -- --book songshi --from 1 --to 30
 *   npm run crawl -w @all-history/api -- --cat 编年
 *   npm run crawl -w @all-history/api -- --all [--force]
 */
import { BOOKS, bookOf } from '../src/config.js';
import { open, upsertBook, hasJuan, saveCatalog, saveJuan, catalogOf } from '../src/lib/db.js';
import { indexOf, fetchJuan } from '../src/lib/sources/index.js';

const argv = process.argv.slice(2);
const arg = (k: string, d?: string): string | undefined => {
  const i = argv.indexOf(k);
  return i >= 0 ? argv[i + 1] : d;
};
const flag = (k: string): boolean => argv.includes(k);

const ALL = flag('--all');
const FORCE = flag('--force');
const CAT = arg('--cat');
const BOOK = arg('--book');
const FROM = Number(arg('--from', '1'));
const TO = Number(arg('--to', '0'));

const db = open();
for (const b of BOOKS) upsertBook(db, b);

const targets = BOOKS.filter((b) => {
  if (b.mode === 'ref') return false;
  if (BOOK) return b.slug === BOOK;
  if (CAT) return b.cat === CAT;
  return ALL;
});

if (!targets.length) {
  console.log('没有匹配的书；用 --book / --cat / --all 指定范围');
  process.exit(1);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let ok = 0;
let skip = 0;
let fail = 0;

for (const book of targets) {
  const b = bookOf(book.slug)!;
  process.stdout.write(`\n【${b.name}】${b.juan} 卷 · src=${b.src}\n`);

  let list = catalogOf(db, b.slug);
  if (!list.length) {
    try {
      const idx = await indexOf(b);
      saveCatalog(db, b.slug, idx);
      list = catalogOf(db, b.slug);
      process.stdout.write(`  目录 ${list.length} 条\n`);
    } catch (e) {
      console.log(`  目录抓取失败: ${(e as Error).message}`);
      fail++;
      continue;
    }
  }

  for (const row of list) {
    const no = row.no;
    if (no < FROM) continue;
    if (TO && no > TO) continue;
    if (!FORCE && hasJuan(db, b.slug, no)) { skip++; continue; }

    const entry = { no, title: row.title, url: '' };
    const full = db
      .prepare('SELECT url FROM catalog WHERE book=? AND no=?')
      .get(b.slug, no) as { url: string } | undefined;
    if (!full?.url) { fail++; continue; }

    try {
      const r = await fetchJuan(b, { ...entry, url: full.url });
      if (!r) { fail++; process.stdout.write('×'); continue; }
      saveJuan(db, b.slug, no, r.title, r.paras, r.source);
      ok++;
      process.stdout.write('.');
    } catch (e) {
      fail++;
      process.stdout.write('×');
    }
    await sleep(320 + Math.random() * 380);
  }
}

console.log(`\n\n完成：入库 ${ok} 卷，跳过 ${skip} 卷，失败 ${fail} 卷`);
db.close();