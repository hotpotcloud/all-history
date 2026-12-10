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

/** 找出当前视口起点所在的段落序号：取起点侧仍在视口内的最后一段
 *  竖排的段落从右往左排，起点侧的段落 rect.right 最大，所以要挑最大值而不是逐个覆盖 */
export function firstVisible(box: HTMLElement, layout: Layout): number {
  const c = box.getBoundingClientRect();
  const edge = layout === 'v' ? c.right : c.top;
  const paras = box.querySelectorAll<HTMLElement>('[data-para]');
  let idx = 0;
  let lead = -Infinity;
  for (const p of paras) {
    const r = p.getBoundingClientRect();
    const at = layout === 'v' ? r.right : r.top;
    if (at <= edge + 6 && at > lead) {
      lead = at;
      idx = Number(p.dataset.para);
    }
  }
  return idx;
}

export function useReaderPos(key: string, layout: Layout, ready: boolean, layoutSig = '') {
  const boxRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const saved = usePrefs((s) => s.pos[key]);
  const setPos = usePrefs((s) => s.setPos);
  const timer = useRef<number | null>(null);

  /** 数据到位后恢复到上次位置（含切换版式、改字号后重排） */
  useEffect(() => {
    if (!ready) return;
    const box = boxRef.current;
    const body = bodyRef.current;
    if (!box || !body) return;
    const b = saved?.b ?? 0;
    const raf = requestAnimationFrame(() => {
      const el = body.querySelector<HTMLElement>(`[data-para="${b}"]`);
      // 竖排按叶翻，段落必须贴住起点侧，留白会让它落到下一叶
      if (el) alignPara(box, el, layout, layout === 'v' ? 0 : 20);
    });
    return () => cancelAnimationFrame(raf);
    // 只依赖数据就绪、卷、版式与版式签名；不跟随 saved 变化，否则滚动时会被拽回
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, key, layout, layoutSig]);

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