/**
 * 源一：中国古典文学网 zggdwx.com
 * 静态路径 /{slug}.html（目录）、/{slug}/{N}.html（正文），UTF-8。
 */
import type { Book } from '@all-history/shared';
import { get, clean, dedupKey } from '../http.js';
import type { Adapter, IndexEntry, JuanContent } from './types.js';

const HOST = 'https://www.zggdwx.com';

export const zggdwx: Adapter = {
  async indexOf(book: Book): Promise<IndexEntry[]> {
    const slug = book.ref ?? book.slug;
    const html = await get(`${HOST}/${slug}.html`);
    if (!html) throw new Error('索引页不存在: ' + slug);

    const map = new Map<number, IndexEntry>();
    const withTitle = new RegExp(`href="/${slug}/(\\d+)\\.html"[^>]*>([^<]{0,40})<`, 'g');
    let m: RegExpExecArray | null;
    while ((m = withTitle.exec(html))) {
      const no = +m[1];
      if (!map.has(no)) map.set(no, { no, url: `${HOST}/${slug}/${no}.html`, title: clean(m[2]) });
    }
    // 目录页有纯链接无文本的情况，补一遍
    const bare = new RegExp(`/${slug}/(\\d+)\\.html`, 'g');
    while ((m = bare.exec(html))) {
      const no = +m[1];
      if (!map.has(no)) map.set(no, { no, url: `${HOST}/${slug}/${no}.html`, title: '' });
    }
    return [...map.values()].sort((a, b) => a.no - b.no);
  },

  async fetchJuan(book: Book, entry: IndexEntry): Promise<JuanContent | null> {
    const html = await get(entry.url);
    if (!html) return null;
    const r = parseJuan(html, book.name);
    if (!r.paras.length) return null;
    return { ...r, source: entry.url };
  }
};

function parseJuan(html: string, bookName: string): { title: string; paras: string[] } {
  const h = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const title = h ? clean(h[1]) : '';
  const s = html.indexOf('class="content');
  const e = s >= 0 ? html.indexOf('class="footer"', s) : -1;
  const seg = s >= 0 ? html.slice(s, e > s ? e : undefined) : html;

  const paras: string[] = [];
  const seen = new Set<string>();
  const re = /<p[^>]*>([\s\S]*?)<\/p>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(seg))) {
    let x = clean(m[1]);
    if (x.length < 10) continue;
    if (/^(上一章|下一章|上一页|下一页|返回目录|目录|首页|广告)/.test(x)) continue;
    x = stripHead(x, bookName, title);
    if (x.length < 8) continue;
    const key = dedupKey(x);
    if (seen.has(key)) continue;
    seen.add(key);
    paras.push(x);
  }
  return { title: title || '（无题）', paras };
}

/** 正文首段常把书名与卷题重抄一遍，剥掉 */
function stripHead(x0: string, bookName: string, title: string): string {
  let x = x0;
  if (bookName && x.startsWith(bookName)) x = x.slice(bookName.length);
  const t = (title || '').replace(/\s+/g, '');
  if (t.length > 3) {
    let k = 0;
    let i = 0;
    let ok = true;
    while (k < t.length && i < x.length) {
      if (!/\s/.test(x[i])) {
        if (x[i] !== t[k]) { ok = false; break; }
        k++;
      }
      i++;
    }
    if (ok && k === t.length) x = x.slice(i);
  }
  return x.replace(/^[\s\u3000]+/, '');
}