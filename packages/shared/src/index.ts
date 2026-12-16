/** 前后端共享的类型与常量：书目、卷目、朝代轴、中文数字 */

export type Cat =
  | '正史' | '补史' | '编年' | '纪事本末' | '别史' | '政书' | '地理'
  | '史评' | '目录' | '传记' | '杂史' | '演义' | '小说' | '笔记' | '民国';

/** 十五函的固定次序 —— 函序即史学的读法：先立本纪，再补编年，旁及制度山川，终以小说笔记与民国 */
export const CAT_ORDER: Cat[] = [
  '正史', '补史', '编年', '纪事本末', '别史', '政书', '地理',
  '史评', '目录', '传记', '杂史', '演义', '小说', '笔记', '民国'
];

/** 函的序数（一…十五）与一句话提要 */
export const CAT_META: Record<Cat, { idx: string; desc: string }> = {
  正史: { idx: '一', desc: '纪传体官修国史 · 二十四部为骨' },
  补史: { idx: '二', desc: '清史稿 · 新元史，续正史之尾' },
  编年: { idx: '三', desc: '以年为经，以事为纬' },
  纪事本末: { idx: '四', desc: '一事一篇，首尾完具' },
  别史: { idx: '五', desc: '国别 · 载记 · 辑佚，正史之外' },
  政书: { idx: '六', desc: '典章制度 · 律令百官' },
  地理: { idx: '七', desc: '水道 · 伽蓝 · 行记 · 方志' },
  史评: { idx: '八', desc: '辨章学术，考镜源流' },
  目录: { idx: '九', desc: '辨章学术，考镜源流' },
  传记: { idx: '十', desc: '碑传 · 谱录 · 人物' },
  杂史: { idx: '十一', desc: '野记 · 见闻 · 私史' },
  演义: { idx: '十二', desc: '以史为骨，敷演成篇' },
  小说: { idx: '十三', desc: '章回 · 拟话本 · 世情' },
  笔记: { idx: '十四', desc: '志怪 · 博物 · 传闱' },
  民国: { idx: '十五', desc: '民国 · 近现代史著' }
};

export type SourceKey = 'zgg' | 'zdic' | 'xug' | 'dzg';

export interface Book {
  slug: string;
  name: string;
  author: string;
  dyn: string;
  era: string;
  juan: number;
  cat: Cat;
  ord: number;
  src: SourceKey;
  mode: 'full' | 'ref';
  /** 源站定位：古典文学网 slug / 虚阁路径 / 殆知阁分类路径 */

  ref?: string;
  /** 汉典古籍的 pid */
  pid?: string;
  note?: string;
  /** 已入库卷数 */
  done?: number;
  /** 已入库字数 */
  chars?: number;
}

export interface CatalogEntry {
  no: number;
  title: string;
  has: 0 | 1;
  chars: number;
}

export interface BookDetail extends Book {
  juanList: CatalogEntry[];
}

export interface JuanText {
  book: string;
  name: string;
  author: string;
  era: string;
  no: number;
  title: string;
  kind: string;
  chars: number;
  paras: string[];
}

export interface SearchHit {
  book: string;
  bookname: string;
  juan: number;
  title: string;
  para: number;
  snippet: string;
}

export interface Stats {
  books: number;
  catalogued: number;
  juan: number;
  blocks: number;
  chars: number;
}

/* ---------------- 朝代轴：上古 → 民国 ---------------- */

/** [标签, 起, 止]，值为时间序号，用于排序与时序筛选 */
export const DYNAXIS: Array<[string, number, number]> = [
  ['上古', 0, 0], ['夏', 1, 1], ['商', 2, 2], ['西周', 3, 3], ['春秋', 4, 4], ['战国', 5, 5],
  ['秦', 6, 6], ['西汉', 7, 7], ['东汉', 8, 8], ['三国', 9, 9], ['两晋', 10, 11], ['南北朝', 12, 12],
  ['隋', 13, 13], ['唐', 14, 14], ['五代', 15, 15], ['十国', 16, 16], ['北宋', 17, 17], ['南宋', 18, 18],
  ['辽', 19, 19], ['金', 20, 20], ['西夏', 21, 21], ['元', 22, 22], ['明', 23, 23], ['清', 24, 24],
  ['民国', 25, 25]
];

/** 跨代书按区间命中多个朝代节点 */
export const DYSPAN: Record<string, [number, number] | null> = {
  上古: [0, 0], 夏: [1, 1], 夏商: [1, 2], 商周: [2, 3], 西周: [3, 3], 春秋: [4, 4],
  春秋战国: [4, 5], 战国: [5, 5], '战国-五代': [5, 15], 秦汉: [6, 8], 秦: [6, 6],
  西汉: [7, 7], 两汉: [7, 8], 东汉: [8, 8], 东汉末: [8, 8], 汉末三国: [8, 9], 三国: [9, 9],
  西晋: [10, 10], 东晋: [11, 11], 两晋: [10, 11], 南北朝: [12, 12], 隋: [13, 13],
  隋唐: [13, 14], 唐: [14, 14], 五代: [15, 15], 十国: [16, 16], 北宋: [17, 17], 南宋: [18, 18],
  两宋: [17, 18], 辽: [19, 19], 金: [20, 20], 西夏: [21, 21], 宋辽金元: [17, 22], 元: [22, 22],
  明: [23, 23], 明清: [23, 24], 清: [24, 24], 清末民国: [24, 25], 民国: [25, 25],
  通代: [0, 25],
  '上古-汉': [0, 8], '上古-唐': [0, 14], '上古-五代': [0, 15], '上古-隋': [0, 13], '上古-南宋': [0, 18],
  专题: null
};

export function spanOf(dyn: string | undefined): [number, number] | null {
  if (!dyn) return null;
  const s = DYSPAN[dyn];
  if (s !== undefined) return s;
  const parts = String(dyn).split(/[-－—]/);
  if (parts.length === 2) {
    const a = DYSPAN[parts[0]];
    const b = DYSPAN[parts[1]];
    if (a && b) return [Math.min(a[0], b[0]), Math.max(a[1], b[1])];
  }
  return null;
}

/** 函内排序键：函序 → 存目置后 → 朝代起点 → ord（明清 排在明之后、清之前） */
export function shelfSort(a: Book, b: Book): number {
  const ca = CAT_ORDER.indexOf(a.cat);
  const cb = CAT_ORDER.indexOf(b.cat);
  if (ca !== cb) return (ca < 0 ? 99 : ca) - (cb < 0 ? 99 : cb);
  const ra = a.mode === 'ref';
  const rb = b.mode === 'ref';
  if (ra !== rb) return ra ? 1 : -1;
  const sa = spanOf(a.dyn);
  const sb = spanOf(b.dyn);
  const ka = sa ? sa[0] + (a.dyn === '明清' ? 0.5 : 0) : 99;
  const kb = sb ? sb[0] + (b.dyn === '明清' ? 0.5 : 0) : 99;
  if (ka !== kb) return ka - kb;
  return (a.ord || 99) - (b.ord || 99);
}

/* ---------------- 中文卷次 ---------------- */

const DIGIT = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

function cn(n: number): string {
  if (n < 10) return DIGIT[n];
  if (n < 20) return '十' + (n % 10 ? DIGIT[n % 10] : '');
  if (n < 100) return DIGIT[Math.floor(n / 10)] + '十' + (n % 10 ? DIGIT[n % 10] : '');
  if (n < 1000) {
    const h = Math.floor(n / 100);
    const r = n % 100;
    return DIGIT[h] + '百' + (r === 0 ? '' : r < 10 ? '〇' + DIGIT[r] : cn(r));
  }
  return String(n);
}

/** 卷次标签：1 → 卷第一，12 → 卷第十二，120 → 卷第一百二十 */
export function juanLabel(no: number): string {
  return '卷' + cn(no);
}

/** 卷题里剥掉「卷第一」前缀与重复书名，用于列表展示 */
export function shortTitle(title: string | undefined, bookName?: string): string {
  let t = (title || '').trim();
  t = t.replace(/^卷[第一二三四五六七八九十百千零〇\d]+\s*/, '')
       .replace(/^第[一二三四五六七八九十百千零〇\d]+[卷回则]\s*/, '')
       .trim();
  if (bookName && t.startsWith(bookName)) t = t.slice(bookName.length).trim();
  return t || (title || '');
}

export function fmtNum(n: number | undefined | null): string {
  return (n ?? 0).toLocaleString('zh-CN');
}