/** 书脊墙的尺寸换算：宽度与高度都按卷数取对数，避免《施公案》528 卷压成一面墙 */
import { SPINE } from '@/lib/constants';

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** 对数归一：0 末卷、1 最巨帙 */
export function span(juan: number, maxJuan: number): number {
  const n = Math.max(1, juan || 1);
  const m = Math.max(2, maxJuan || 2);
  return Math.log(n + 1) / Math.log(m + 1);
}

/** 书脊宽：4.6–15px，卷越多越厚；两端拉得开，墙才有节奏而不是一排等宽柱 */
export function spineW(juan: number, maxJuan: number): number {
  return clamp(SPINE.base * (0.55 + 1.6 * span(juan, maxJuan)), SPINE.wMin, SPINE.wMax);
}

/** 书脊高：116–262px，底边对齐，矮的靠下；同卷数的一排书按序号给 ±5px 错落，否则像栅栏 */
export function spineH(juan: number, maxJuan: number, seed = 0): number {
  const base = SPINE.hMin + (SPINE.hMax - SPINE.hMin) * span(juan, maxJuan);
  const jitter = (Math.abs(Math.imul(seed + 1, 2654435761)) % 11) - 5;
  return clamp(base + jitter, SPINE.hMin - 6, SPINE.hMax);
}

/** 书脊竖排书名的最小宽度：fit 之后极少有书宽到能排字，认书主要靠悬停卡 */
export const NAME_MIN_W = 10.5;

/** 竖排书名长度 → 字号，长了就缩，避免溢出脊面 */
export function spineFont(name: string): number {
  const n = name.replace(/[《》（）()]/g, '').length;
  if (n <= 3) return 9.5;
  if (n <= 5) return 8.8;
  return 8.2;
}