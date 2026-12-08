import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** 中文数字：1 → 一，12 → 十二 */
const DIGIT = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
export function cnNum(n: number): string {
  if (n < 10) return DIGIT[n];
  if (n < 20) return '十' + (n % 10 ? DIGIT[n % 10] : '');
  if (n < 100) return DIGIT[Math.floor(n / 10)] + '十' + (n % 10 ? DIGIT[n % 10] : '');
  return String(n);
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/** 滚动到某元素，带顶部偏移（避免被固定顶栏遮住） */
export function scrollToEl(el: HTMLElement | null, offset = 92): void {
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.pageYOffset - offset;
  window.scrollTo({ top, behavior: 'smooth' });
}