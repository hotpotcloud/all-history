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
    // 文件名**必须用原样**：同一批书里 1.htm 与 01.htm 并存，补零与否由站点决定。
    const list: Array<{ title: string; pages: string[] }> = [];
    let cur: { title: string; pages: string[] } | null = null;

    // 有的书目录页是大写标签（<A HREF="00.htm">），有的把标题包在 <span>/<font> 里，
    // 所以链接文本要允许中间有标签，且整体大小写不敏感，否则整本目录为空。
    const re = /<a[^>]+href="(\d+\.(?:htm|html))"[^>]*>([\s\S]{0,120}?)<\/a>/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(html))) {
      const file = m[1];
      const text = clean(m[2]);
      if (/^[（(]?\d+[)）]?$/.test(text)) {
        cur?.pages.push(file);
        continue;
      }
      if (!text) {
        // 少数书的目录页只有裸链接、没有标题文字（fslj / xxkyj），
        // 不能当噪声丢掉，用文件名兜一个可读标题。
        if (/^(00|0)$/.test(m[1])) continue;
        cur = { title: `卷 ${m[1]}`, pages: [file] };
        list.push(cur);
        continue;
      }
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
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/<!--[^>]*>/g, '')
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .split(/<br\s*\/?>/i)
        .map((x) => clean(x))
        .filter((x) => x.length > 1);

      for (const x of lines) {
        if (/^(首页|末页|上一页|下一页|回目录|返回|打印|关闭)/.test(x)) continue;
        // 版式三把回目写成正文第一行，不滤掉会在卷首重复一次标题
        if (sameText(x, title) || sameText(x, entry.title)) continue;
        // 版式三的回目带「第X回」前缀，与 title（无前缀）文本不等，按形态再滤一次
        if (/^第[一二三四五六七八九十百〇]{1,4}回/.test(x) && x.length <= 40) continue;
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

/** 去掉全部空白后比较：回目的全角空格与小标题的写法常有差异 */
function sameText(a: string, b: string): boolean {
  const n = (s: string) => s.replace(/\s/g, '');
  return !!b && n(a) === n(b);
}

/** 正文定位：站点有三套版式并存，都要认，否则整卷返回 null。
 *  ① 老版式：class="jz" 分隔线之后的第一个 td；
 *  ② 2024 后新增书目：<hr color="#FFFFFF"> 之后的裸 td；
 *  ③ 早期小字版：<TD class="tt2">（大写标签、<BR> 断行）。 */
function bodyOf(html: string): string {
  const label = html.indexOf('class="jz"');
  if (label >= 0) {
    const s = html.indexOf('<td>', label + 8);
    if (s >= 0) {
      const from = s + 4;
      const m = /<tr[\s>]/i.exec(html.slice(from));
      const body = html.slice(from, m ? from + m.index : undefined);
      if (body.trim()) return body;
    }
  }

  const hr = html.indexOf('<hr color="#FFFFFF">');
  if (hr >= 0) {
    const s = html.indexOf('<td', hr);
    const e = html.indexOf('</td>', s);
    if (s >= 0 && e > s) return html.slice(s, e);
  }

  const td = /<td[^>]*class="?tt2/i.exec(html);
  if (td) {
    const s = html.indexOf('>', td.index);
    const e = html.toLowerCase().indexOf('</td>', s);
    if (s > 0 && e > s) return html.slice(s + 1, e);
  }
  return '';
}