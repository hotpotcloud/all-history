/**
 * 源二：汉典古籍 gj.zdic.net
 * 书页 /shibu/{pid}/ 列卷，单卷 /shibu/{pid}/{cid}.html，一页即一卷。
 */
import type { Book } from '@all-history/shared';
import { get, clean, divSlice, dedupKey } from '../http.js';
import type { Adapter, IndexEntry, JuanContent } from './types.js';

const HOST = 'https://gj.zdic.net';

export const zdic: Adapter = {
  async indexOf(book: Book): Promise<IndexEntry[]> {
    const pid = book.ref ?? String(book.pid);
    const html = await get(`${HOST}/shibu/${pid}/`);
    if (!html) throw new Error('汉典书页不存在: ' + pid);

    const re = new RegExp(`<a[^>]+href="/shibu/${pid}/(\\d+)\\.html"[^>]*>([\\s\\S]{0,80}?)</a>`, 'g');
    const map = new Map<number, string>();
    let m: RegExpExecArray | null;
    while ((m = re.exec(html))) {
      const cid = +m[1];
      if (map.has(cid)) continue;
      map.set(cid, clean(m[2]).replace(/\(\d+\)$/, '').trim());
    }

    const list: IndexEntry[] = [...map.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([cid, title], i) => ({ no: i + 1, url: `${HOST}/shibu/${pid}/${cid}.html`, title }));

    if (!list.length) throw new Error('汉典卷目为空: ' + pid);
    return list;
  },

  async fetchJuan(_book: Book, entry: IndexEntry): Promise<JuanContent | null> {
    const html = await get(entry.url);
    if (!html) return null;

    const at = html.indexOf('class="article-body');
    if (at < 0) return null;
    const start = html.lastIndexOf('<div', at);
    const seg = divSlice(html, start);

    const title =
      seg.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ??
      html.match(/<h1 class="title-article">([\s\S]*?)<\/h1>/)?.[1] ??
      entry.title;

    const paras: string[] = [];
    const re = /<(h2|h3|p|dd)\b[^>]*>([\s\S]*?)<\/\1>/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(seg))) {
      let x = clean(m[2]);
      if (!x) continue;
      if (/^(上一章|下一章|上一页|下一页|返回|目录|首页|广告|作者：)/.test(x)) continue;
      if (m[1].toLowerCase() === 'h2' || m[1].toLowerCase() === 'h3') x = `〔${x}〕`;
      paras.push(x);
    }

    // 少数卷（如《台湾通史》）只用 <br> 断行，没有 <p>
    if (!paras.length) {
      const lines = seg
        .replace(/<br\s*\/?>/gi, '\n')
        .split('\n')
        .map((s) => clean(s))
        .filter(Boolean);
      for (const ln of lines) {
        if (ln.length <= 220) { paras.push(ln); continue; }
        const sents = ln.split(/(?<=[。！？；])/);
        let buf = '';
        for (const s of sents) {
          if (buf && buf.length + s.length > 180) { paras.push(buf); buf = ''; }
          buf += s;
        }
        if (buf) paras.push(buf);
      }
    }

    if (!paras.length) return null;
    return { title: clean(title) || entry.title, paras, source: entry.url };
  }
};

/** 供去重使用的工具，保留导出避免打包器 tree-shake 报未用 */
export const _dedupKey = dedupKey;