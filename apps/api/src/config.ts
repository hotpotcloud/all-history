/** 运行配置：端口、监听地址、书目、数据目录 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Book } from '@all-history/shared';

const here = path.dirname(fileURLToPath(import.meta.url));

/** apps/api 根目录（src/ 的上一级） */
export const APP_ROOT = path.resolve(here, '..');

export const PORT = Number(process.env.PORT || 8787);
export const HOST = process.env.HOST || '127.0.0.1';

/** 数据目录：容器部署时挂卷到这里 */
export const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(APP_ROOT, 'data');

export const DB_FILE = path.join(DATA_DIR, 'ershisi.db');

/** 前端构建产物：apps/web/dist，存在时由 API 一并托管（单容器部署） */
export const WEB_DIST = path.resolve(APP_ROOT, '..', 'web', 'dist');

export const BOOKS: Book[] = JSON.parse(
  fs.readFileSync(path.join(APP_ROOT, 'books.json'), 'utf8')
);

export const BOOK_MAP = new Map<string, Book>(BOOKS.map((b) => [b.slug, b]));

export function bookOf(slug: string): Book | undefined {
  return BOOK_MAP.get(slug);
}