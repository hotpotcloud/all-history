/**
 * 源站探测：新增书目之前先跑一遍，确认能列卷、能取正文
 *   npm run probe -- https://www.zggdwx.com/songshi.html        （目录）
 *   npm run probe -- https://www.zggdwx.com/songshi/1.html      （正文）
 *   npm run probe -- https://gj.zdic.net/shibu/1234/            （汉典目录）
 *   npm run probe -- https://www.xuges.com/gdwx/xxx/index.htm   （虚阁目录）
 *
 * 已知域名的页面会直接走对应适配器，验的就是真实抓取链路。
 */
import type { Book } from '@all-history/shared';
import { get, clean } from '../src/lib/http.js';
import { adapterOf } from '../src/lib/sources/index.js';

const arg = process.argv[2];
if (!arg) {
  console.error('用法: npm run probe -- <目录页或正文页 URL>');
  process.exit(1);
}
const target = parseTarget(arg);
const t0 = Date.now();

if (target) {
  console.log(`已知源: ${target.src}  ref=${target.ref}${target.no ? `  卷=${target.no}` : ''}`);
  const book: Book = {
    slug: target.ref,
    name: target.name ?? target.ref,
    author: '',
    dyn: '专题',
    era: '',
    juan: 0,
    cat: '正史',
    ord: 99,
    src: target.src,
    ref: target.ref,
    pid: target.src === 'zdic' ? target.ref : undefined,
    mode: 'full'
  };
  const adapter = adapterOf(book);

  try {
    const list = await adapter.indexOf(book);
    console.log(`✓ 目录 ${list.length} 卷 · ${Date.now() - t0}ms`);
    list.slice(0, 3).forEach((x) => console.log(`    ${x.no}. ${x.title || '(无题)'} → ${x.url}`));
    if (list.length > 3) console.log(`    …末卷 ${list[list.length - 1].no}. ${list[list.length - 1].title || '(无题)'}`);

    const probeNo = target.no ?? list[0]?.no;
    const entry = list.find((x) => x.no === probeNo) ?? list[0];
    if (entry) {
      const r = await adapter.fetchJuan(book, entry);
      if (!r) {
        console.log(`× 正文取不到（适配器返回 null）: ${entry.url}`);
      } else {
        const chars = r.paras.reduce((a, s) => a + s.length, 0);
        console.log(`\n✓ 正文「${r.title}」${r.paras.length} 段 / ${chars} 字`);
        console.log(`  首段: ${r.paras[0]?.slice(0, 80) ?? ''}…`);
        if (chars < 300) console.log('  ⚠ 字数过少，疑为空壳页或反爬，建议换源');
      }
    }

    if (list.length >= 5) {
      console.log('\n下一步: 把这条写进 apps/api/books.json（dyn/cat 必须合法），再 npm run crawl -- --book <slug>');
    } else {
      console.log('\n⚠ 目录条目不足 5 条，检查书号/路径是否正确');
    }
  } catch (e) {
    console.error('× 适配器失败:', (e as Error).message);
    process.exit(1);
  }
  process.exit(0);
}

/* ---------- 未知域名：通用探测 ---------- */
const html = await get(arg, { tries: 2, timeout: 25_000 });
if (!html) {
  console.error('× 404 —— 页面不存在或已下架');
  process.exit(1);
}
console.log(`✓ 200 · ${(html.length / 1024).toFixed(1)}KB · ${Date.now() - t0}ms`);
console.log(`  编码: ${guessEnc(html)}`);
console.log(`  标题: ${clean(/<title>([^<]*)<\/title>/i.exec(html)?.[1] ?? '(无)')}`);

const urls = new Set<string>();
for (const m of html.matchAll(/\/[\w./-]*?(\d+)\.html?/g)) {
  const u = m[0];
  if (!urls.has(u)) urls.add(u);
  if (urls.size > 300) break;
}
console.log(`  分卷式链接: ${urls.size} 条`);
[...urls].slice(0, 4).forEach((u) => console.log(`    ${u}`));

const paras = textBlocks(html);
const longest = paras.sort((a, b) => b.length - a.length)[0] ?? '';
console.log(`  文本块: ${paras.length} 段，最长 ${longest.length} 字`);
if (longest) console.log(`  首段: ${longest.slice(0, 80)}…`);

console.log('\n判定:');
console.log(`  目录页? ${urls.size >= 5 ? '是' : '否（分卷链接不足 5 条）'}`);
console.log(`  正文页? ${longest.length >= 200 ? '是' : '否（正文不足 200 字）'}`);
console.log('  未知域名需先写适配器（见 docs/catalog.md 第 8 节），再接进 books.json');

function parseTarget(
  u: string
): { src: 'zgg' | 'zdic' | 'xug'; ref: string; no?: number; name?: string } | null {
  let m = /zggdwx\.com\/([\w-]+)\/index\.html/i.exec(u) ?? /zggdwx\.com\/([\w-]+)\/(\d+)\.html/i.exec(u);
  if (m) return { src: 'zgg', ref: m[1], no: m[2] ? +m[2] : undefined };

  m = /zggdwx\.com\/([\w-]+)\.html/i.exec(u);
  if (m) return { src: 'zgg', ref: m[1] };

  m = /gj\.zdic\.net\/shibu\/(\d+)/i.exec(u);
  if (m) return { src: 'zdic', ref: m[1] };

  m = /xuges\.com\/([\w/-]+?)\/index\.htm/i.exec(u);
  if (m) return { src: 'xug', ref: m[1] };

  m = /xuges\.com\/([\w/-]+?)\/(\d+)\.htm/i.exec(u);
  if (m) return { src: 'xug', ref: m[1], no: +m[2] };

  return null;
}

function guessEnc(s: string): string {
  const bad = (s.match(/\uFFFD/g) || []).length;
  const cjk = (s.match(/[\u4e00-\u9fa5]/g) || []).length;
  if (bad > 2) return `疑似 GBK 被误当 UTF-8（替换符 ${bad}）`;
  if (cjk < 20) return '中文过少，可能不是正文页';
  return 'UTF-8（正常）';
}

function textBlocks(html: string): string[] {
  const body = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<head[\s\S]*?<\/head>/gi, '');
  return body
    .split(/<\/p>|<br\s*\/?>/i)
    .map((c) => clean(c))
    .filter((t) => t.length >= 30);
}