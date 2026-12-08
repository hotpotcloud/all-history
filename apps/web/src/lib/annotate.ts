/** 批注分段：把段落文本按批注区间切成 [前, 高亮, 后]，供阅读器渲染 */
import type { Annotation } from '@/stores/prefs';
import { ANNO_COLORS, type AnnoKey } from '@/lib/constants';

export interface Segment {
  text: string;
  anno?: Annotation;
  color?: string;
  bg?: string;
}

export function colorOf(key: AnnoKey): { dot: string; bg: string; name: string } {
  return ANNO_COLORS.find((c) => c.key === key) ?? ANNO_COLORS[0];
}

/** 同一段可叠加多条批注；按起点排序后依次切分，重叠部分并入先出现者 */
export function slicePara(text: string, anns: Annotation[], block: number): Segment[] {
  const here = anns
    .filter((a) => a.block === block && a.end > a.start)
    .sort((a, b) => a.start - b.start);
  if (!here.length) return [{ text }];

  const out: Segment[] = [];
  let cur = 0;
  for (const a of here) {
    const s = Math.max(0, Math.min(a.start, text.length));
    const e = Math.max(s, Math.min(a.end, text.length));
    if (s > cur) out.push({ text: text.slice(cur, s) });
    if (e > s) {
      const c = colorOf(a.color);
      out.push({ text: text.slice(s, e), anno: a, color: c.dot, bg: c.bg });
      cur = e;
    }
  }
  if (cur < text.length) out.push({ text: text.slice(cur) });
  return out.length ? out : [{ text }];
}

/** 取选区文本 + 段内偏移，作为新批注的锚点 */
export function selectionAnchor(
  block: number,
  range: Range
): { block: number; start: number; end: number; text: string } | null {
  const host = range.startContainer.parentElement?.closest<HTMLElement>('[data-para]');
  if (!host || Number(host.dataset.para) !== block) return null;
  const full = host.textContent ?? '';
  const pre = range.cloneRange();
  pre.selectNodeContents(host);
  pre.setEnd(range.startContainer, range.startOffset);
  const start = pre.toString().length;
  const text = range.toString();
  if (!text.trim()) return null;
  return { block, start, end: start + text.length, text };
}