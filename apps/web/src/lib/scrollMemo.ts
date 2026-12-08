/**
 * 滚动位置备忘：记录每个路由（含查询串）的滚动高度。
 * 纯内存 Map —— 只在一次会话内有效；刷新由浏览器自己恢复。
 * 不放 sessionStorage：书墙很高，每次滚动都写存储会掉帧。
 */
const memo = new Map<string, number>();

export function saveScroll(key: string, y: number): void {
  memo.set(key, Math.round(y));
}

export function getScroll(key: string): number {
  return memo.get(key) ?? 0;
}

export function clearScroll(key?: string): void {
  if (key) memo.delete(key);
  else memo.clear();
}