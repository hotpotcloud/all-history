// 源一：zggdwx（中国古典文学网）。静态路径 /{slug}.html、/{slug}/{N}.html 仍可用。
import { get, clean } from './http.mjs';

const HOST = 'https://www.zggdwx.com';

export async function indexOf(book) {
  const slug = book.ref || book.slug;
  const html = await get(`${HOST}/${slug}.html`);
  if (!html) throw new Error('索引页不存在: ' + slug);
  const re = new RegExp(`href="/${slug}/(\\d+)\\.html"[^>]*>([^<]{0,40})<`, 'g');
  const map = new Map();
  let m;
  while ((m = re.exec(html))) {
    const no = +m[1];
    if (!map.has(no)) map.set(no, { no, url: `${HOST}/${slug}/${no}.html`, title: clean(m[2]) });
  }
  const re2 = new RegExp(`/${slug}/(\\d+)\\.html`, 'g');
  while ((m = re2.exec(html))) {
    const no = +m[1];
    if (!map.has(no)) map.set(no, { no, url: `${HOST}/${slug}/${no}.html`, title: '' });
  }
  return [...map.values()].sort((a, b) => a.no - b.no);
}

export function parseJuan(html, bookName) {
  const h = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const title = h ? clean(h[1]) : '';
  const s = html.indexOf('class="content');
  const e = s >= 0 ? html.indexOf('class="footer"', s) : -1;
  const seg = s >= 0 ? html.slice(s, e > s ? e : undefined) : html;
  const paras = [], seen = new Set();
  const re = /<p[^>]*>([\s\S]*?)<\/p>/gi;
  let m;
  while ((m = re.exec(seg))) {
    let x = clean(m[1]);
    if (x.length < 10) continue;
    if (/^(上一章|下一章|上一页|下一页|返回目录|目录|首页|广告)/.test(x)) continue;
    x = stripHead(x, bookName, title);
    if (x.length < 8) continue;
    const key = x.replace(/[\s\p{P}]/gu, '');
    if (seen.has(key)) continue;
    seen.add(key);
    paras.push(x);
  }
  return { title: title || '（无题）', paras };
}

function stripHead(x0, bookName, title) {
  let x = x0;
  if (bookName && x.startsWith(bookName)) x = x.slice(bookName.length);
  const t = (title || '').replace(/\s+/g, '');
  if (t.length > 3) {
    let k = 0, i = 0, ok = true;
    while (k < t.length && i < x.length) {
      if (!/\s/.test(x[i])) { if (x[i] !== t[k]) { ok = false; break; } k++; }
      i++;
    }
    if (ok && k === t.length) x = x.slice(i);
  }
  return x.replace(/^[\s\u3000]+/, '');
}

export async function fetchJuan(book, entry) {
  const html = await get(entry.url);
  if (!html) return null;
  const r = parseJuan(html, book.name);
  if (!r.paras.length) return null;
  return { ...r, source: entry.url };
}