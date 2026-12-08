/**
 * 回到页面时恢复上次滚动位置。
 * 难点：目标页的书墙是异步渲染的，首帧高度往往不够，scrollTo 会被浏览器截断，
 * 所以要逐帧重试直到真正落地（或超时放弃，避免和用户抢滚动条）。
 */
import { useEffect, useLayoutEffect, useRef } from 'react';
import { getScroll, saveScroll } from '@/lib/scrollMemo';

const MAX_TRIES = 90; // ≈1.5s
const TOL = 2;

export function useScrollRestore(key: string, ready = true): void {
  const restoring = useRef(false);

  useLayoutEffect(() => {
    if (!ready) return;
    const target = getScroll(key);
    if (target <= 0) return;

    let tries = 0;
    let raf = 0;
    restoring.current = true;

    const step = () => {
      window.scrollTo(0, target);
      const landed = Math.abs(window.scrollY - target) <= TOL;
      if (landed || tries++ >= MAX_TRIES) {
        restoring.current = false;
        return;
      }
      raf = requestAnimationFrame(step);
    };
    step();

    return () => {
      cancelAnimationFrame(raf);
      restoring.current = false;
    };
  }, [key, ready]);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (restoring.current) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => saveScroll(key, window.scrollY));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
      saveScroll(key, window.scrollY);
    };
  }, [key]);
}