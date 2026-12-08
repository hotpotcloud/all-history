/** 阅读位置：以「段落锚点」记位置，切换竖排/横排后仍然准确；竖排按右缘对齐 */
import { useCallback, useEffect, useRef } from 'react';
import { usePrefs, type Layout } from '@/stores/prefs';

/** 把某段对齐到视口起点：竖排靠右、横排靠上 */
export function alignPara(box: HTMLElement, el: HTMLElement, layout: Layout, pad = 20): void {
  const r = el.getBoundingClientRect();
  const c = box.getBoundingClientRect();
  if (layout === 'v') box.scrollLeft += r.right - c.right - pad;
  else box.scrollTop += r.top - c.top - pad;
}

/** 找出当前视口起点所在的段落序号 */
export function firstVisible(box: HTMLElement, layout: Layout): number {
  const c = box.getBoundingClientRect();
  const paras = box.querySelectorAll<HTMLElement>('[data-para]');
  let idx = 0;
  for (const p of paras) {
    const r = p.getBoundingClientRect();
    const at = layout === 'v' ? r.right : r.top;
    const edge = layout === 'v' ? c.right : c.top;
    if (at <= edge + 6) idx = Number(p.dataset.para);
    else break;
  }
  return idx;
}

export function useReaderPos(key: string, layout: Layout, ready: boolean) {
  const boxRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const saved = usePrefs((s) => s.pos[key]);
  const setPos = usePrefs((s) => s.setPos);
  const timer = useRef<number | null>(null);

  /** 数据到位后恢复到上次位置（含切换版式后重算） */
  useEffect(() => {
    if (!ready) return;
    const box = boxRef.current;
    const body = bodyRef.current;
    if (!box || !body) return;
    const b = saved?.b ?? 0;
    const raf = requestAnimationFrame(() => {
      const el = body.querySelector<HTMLElement>(`[data-para="${b}"]`);
      if (el) alignPara(box, el, layout);
    });
    return () => cancelAnimationFrame(raf);
    // 只依赖数据就绪、卷、版式；不跟随 saved 变化，否则滚动时会被拽回
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, key, layout]);

  const onScroll = useCallback(() => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const box = boxRef.current;
      if (!box) return;
      setPos(key, firstVisible(box, layout));
    }, 220);
  }, [key, layout, setPos]);

  const jump = useCallback(
    (block: number) => {
      const box = boxRef.current;
      const body = bodyRef.current;
      if (!box || !body) return;
      const el = body.querySelector<HTMLElement>(`[data-para="${block}"]`);
      if (el) alignPara(box, el, layout, 12);
    },
    [layout]
  );

  return { boxRef, bodyRef, onScroll, jump, saved };
}