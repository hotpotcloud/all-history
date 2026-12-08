/** 源适配统一接口：书目里 book.src 决定走哪个站 */
import type { Book } from '@all-history/shared';

export interface IndexEntry {
  no: number;
  /** 源站卷页地址；虚阁网为 `path|p1,p2`（一回跨多页） */
  url: string;
  title: string;
}

export interface JuanContent {
  title: string;
  paras: string[];
  source: string;
}

export interface Adapter {
  /** 取全书卷目 */
  indexOf(book: Book): Promise<IndexEntry[]>;
  /** 取单卷正文 */
  fetchJuan(book: Book, entry: IndexEntry): Promise<JuanContent | null>;
}