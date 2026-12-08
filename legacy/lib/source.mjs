// 源适配调度：前端只认 slug，这里按 book.src 决定去哪个站取。
//   src: 'zgg'  zggdwx       ref = slug
//   src: 'zdic' 汉典古籍      ref = pid
//   src: 'xug'  虚阁网        ref = 目录路径，如 ls/tjbm
import * as zgg from './source_zggdwx.mjs';
import * as zdic from './source_zdic.mjs';
import * as xug from './source_xuges.mjs';

const SRC = { zgg, zdic, xug };

export function adapterOf(book) {
  const a = SRC[book.src || 'zgg'];
  if (!a) throw new Error('未知数据源: ' + book.src);
  return a;
}

// 返回 [{no, url, title}]；url 已带上源站信息（xug 为 path|p1,p2）
export async function indexOf(book) {
  return adapterOf(book).indexOf(book);
}

export async function fetchJuan(book, entry) {
  return adapterOf(book).fetchJuan(book, entry);
}

export { clean } from './http.mjs';