/**
 * 源三：虚阁网 xuges.com
 * 目录 /{path}/index.htm，正文 /{path}/{NNN}.htm，GBK 编码。
 * 一回常拆多页（链接文本带 (2)(3)），这里合并成一卷。
 */
import type { Book } from '@all-history/shared';
import { get, clean, dedupKey } from '../http.js';
import type { Adapter, IndexEntry, JuanContent } from './types.js';

const HOST = 'https://www.xuges.com';

export const xuges: Adapter = {
  async indexOf(book: Book): Promise<IndexEntry[]> {
    const p = book.ref;
    if (!p) throw new Error('虚阁书目缺少 ref 路径: ' + book.slug);
    const html = await get(`${HOST}/${p}/index.htm`);
    if (!html) throw new Error('虚阁目录不存在: ' + p);

    // 两种版式都有（表格行 / 密排），统一按链接文本判定：
    // 文本是 (2)(3) 之类 → 上一条的续页；否则为新回新卷。
    const list: Array<{ title: string; pages: string[] }> = [];
    let cur: { title: string; pages: string[] } | null = null;

    const re = /<a[^>]+href="(\d+)\.(?:htm|html)"[^>]*>([^<]*)<\/a>/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(html))) {
      const file = m[1] + '.htm';
      const text = clean(m[2]);
      if (/^[（(]?\d+[)）]?$/.test(text)) {
        cur?.pages.push(file);
        continue;
      }
      if (!text) continue;
      if (/相关资料|提要与目录|^·?目录$|封面|版权页/.test(text)) continue;
      cur = { title: text, pages: [file] };
      list.push(cur);
    }

    if (!list.length) throw new Error('虚阁目录为空: ' + p);
    return list.map((x, i) => ({ no: i + 1, url: `${p}|${x.pages.join(',')}`, title: x.title }));
  },

  async fetchJuan(book: Book, entry: IndexEntry): Promise<JuanContent | null> {
    const [p, pageList] = entry.url.split('|');
    const files = (pageList ?? '').split(',').filter(Boolean);
    const paras: string[] = [];
    const used: string[] = [];
    let title = entry.title;

    for (const f of files) {
      const url = `${HOST}/${p}/${f}`;
      const html = await get(url);
      if (!html) continue;
      used.push(url);

      const t = html.match(/class="t50">([\s\S]*?)<\/td>/)?.[1];
      if (t) {
        const tt = clean(t).replace(/\(\d+\)$/, '').trim();
        if (tt && tt.length > title.length - 2) title = tt;
      }

      const seg = bodyOf(html);
      if (!seg) continue;

      const lines = seg
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .split(/<br\s*\/?>/i)
        .map((x) => clean(x))
        .filter((x) => x.length > 1);

      for (const x of lines) {
        if (/^(首页|末页|上一页|下一页|回目录|返回|打印|关闭)/.test(x)) continue;
        const key = dedupKey(x);
        if (key.length < 2) continue;
        const last = paras.length ? dedupKey(paras[paras.length - 1]) : '';
        if (last === key) continue;
        paras.push(x);
      }
    }

    if (!paras.length) return null;
    void book;
    return { title: title || entry.title, paras, source: used.join(' ') };
  }
};

/** 正文在 class="jz" 分隔线之后的第一个 td 里，遇到 </tr> 截断 */
function bodyOf(html: string): string {
  const label = html.indexOf('class="jz"');
  if (label < 0) return '';
  const s = html.indexOf('<td>', label + 8);
  if (s < 0) return '';
  const from = s + 4;
  const m = /<tr[\s>]/i.exec(html.slice(from));
  return html.slice(from, m ? from + m.index : undefined);
}