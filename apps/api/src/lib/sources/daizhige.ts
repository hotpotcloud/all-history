/**
 * 源五：殆知阁 daizhige.org（开源中华古籍库，正文由 GitHub「殆知阁」txt 转换）
 * 一部书是**一个整页**：正文在 div.markdown-content 里，回目以 <p>第X回…<br> 开头，
 * 段与段之间用 <br> 分行。整页一次取回后按回切分并缓存，避免 100 回各抓 800KB。
 */
import type { Book } from '@all-history/shared';
import { get, dedupKey } from '../http.js';
import type { Adapter, IndexEntry, JuanContent } from './types.js';

const HOST = 'https://www.daizhige.org';
const HEAD = /^第[一二三四五六七八九十百〇]{1,4}回/;
const NOISE = /(殆知阁|daizhige|GitHub|外部数据库|附加信息|转换自|标题：|目录 > |提交反馈|维基文库|Chinese Text Project|友情维护|数据来自)/;
/** 站点自加的收尾标记，不该进正文 */
const END_MARK = /^[【（(]?\s*(全书完|完|終|终)\s*[】）)]?$/;
const DIGIT: Record<string, number> = { 〇: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };

type Part = { no: number; title: string; paras: string[] };

/** 整页缓存：ref → 已切好的回目 */
let memo: { key: string; parts: Part[] } | null = null;

function pageUrl(ref: string): string {
  return `${HOST}/${ref.split('/').map(encodeURIComponent).join('/')}.html`;
}

/** 中文数字转阿拉伯：「一百」→100，「二十三」→23 */
function cnNum(s: string): number {
  let n = 0;
  let cur = 0;
  for (const ch of s) {
    if (ch === '百') {
      n += (cur || 1) * 100;
      cur = 0;
    } else if (ch === '十') {
      n += (cur || 1) * 10;
      cur = 0;
    } else if (DIGIT[ch] !== undefined) {
      cur = DIGIT[ch];
    }
  }
  return n + cur;
}

function tidy(s: string): string {
  return s
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCharCode(+d))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/<[^>]+>/g, '')
    .replace(/[\u00a0\u3000]/g, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/【全[书書]完】/g, '')
    .trim();
}

function split(html: string): Part[] {
  let body = html;
  const s = body.indexOf('markdown-content');
  if (s > 0) body = body.slice(s);
  const f = body.search(/<footer|class="[a-z-]*footer/);
  if (f > 0) body = body.slice(0, f);

  // 先摊平成行：<br> 与 </p> 都是换行，再逐行认回目，避免依赖 <p> 前缀的固定排版
  const lines = body.replace(/<\/p>/gi, '<br>').split(/<br\s*\/?>/i);
  const out: Part[] = [];
  let cur: Part | null = null;
  let seen = new Set<string>();

  for (const raw of lines) {
    const x = tidy(raw);
    if (x.length < 2) continue;
    if (NOISE.test(x)) continue;
    if (END_MARK.test(x)) continue;

    if (HEAD.test(x) && x.length <= 40) {
      const no = cnNum(x.slice(0, x.indexOf('回')));
      if (no) {
        cur = { no, title: x, paras: [] };
        out.push(cur);
        seen = new Set<string>();
        continue;
      }
    }
    if (!cur) continue;
    const k = dedupKey(x);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    cur.paras.push(x);
  }
  return out;
}

async function load(ref: string): Promise<Part[]> {
  if (memo && memo.key === ref) return memo.parts;
  const html = await get(pageUrl(ref), { enc: 'utf8' });
  if (!html) throw new Error('殆知阁无此页: ' + ref);
  const parts = split(html);
  if (!parts.length) throw new Error('殆知阁未识别到回目: ' + ref);
  memo = { key: ref, parts };
  return parts;
}

export const daizhige: Adapter = {
  async indexOf(book: Book): Promise<IndexEntry[]> {
    const parts = await load(book.ref ?? book.slug);
    return parts.map((p) => ({ no: p.no, url: pageUrl(book.ref ?? book.slug) + '#' + p.no, title: p.title }));
  },

  async fetchJuan(book: Book, entry: IndexEntry): Promise<JuanContent | null> {
    const parts = await load(book.ref ?? book.slug);
    const part = parts.find((p) => p.no === entry.no);
    if (!part || !part.paras.length) return null;
    return { title: part.title, paras: part.paras, source: pageUrl(book.ref ?? book.slug) };
  }
};