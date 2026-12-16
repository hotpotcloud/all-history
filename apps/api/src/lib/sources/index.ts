/**
 * 源适配调度：前端只认 slug，这里按 book.src 决定去哪个站取。
 *   zgg  中国古典文学网   ref = slug
 *   zdic 汉典古籍         ref = pid
 *   xug  虚阁网           ref = 目录路径，如 ls/tjbm
 *   dzg  殆知阁           ref = 分类/书名，如 集藏/小说/金瓶梅（整本一页，按回切分）
 */
import type { Book } from '@all-history/shared';
import type { Adapter, IndexEntry, JuanContent } from './types.js';
import { zggdwx } from './zggdwx.js';
import { zdic } from './zdic.js';
import { xuges } from './xuges.js';
import { daizhige } from './daizhige.js';

const REGISTRY: Record<string, Adapter> = { zgg: zggdwx, zdic, xug: xuges, dzg: daizhige };

export function adapterOf(book: Book): Adapter {
  const a = REGISTRY[book.src ?? 'zgg'];
  if (!a) throw new Error('未知数据源: ' + book.src);
  return a;
}

export function indexOf(book: Book): Promise<IndexEntry[]> {
  return adapterOf(book).indexOf(book);
}

export function fetchJuan(book: Book, entry: IndexEntry): Promise<JuanContent | null> {
  return adapterOf(book).fetchJuan(book, entry);
}

export type { Adapter, IndexEntry, JuanContent } from './types.js';
export { clean } from '../http.js';