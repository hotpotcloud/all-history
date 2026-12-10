/** 竖排分页：一屏即一「叶」，滚轮、方向键、热区都按整叶翻。
 *  不做 DOM 分页 —— 内容仍是连续的列流，只是把滚动步进对齐到页宽，
 *  段落锚点、字号调整、跳段全部沿用原来的坐标。
 *
 *  位置不直接信 scrollLeft：vertical-rl 容器的起点停在滚动区间的一端
 *  （Chrome 是 max，少数引擎是 0，往后翻方向相反）。所以在首帧判一次起点，
 *  之后一律用「距起点的距离」算叶号与目标位置。 */
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

/** 两次翻页的最小间隔：一次滚轮会产生十几条事件，不设间隔会连翻好几页 */
const WHEEL_GAP = 280;
/** 触控板的小增量要累计到这里才算一次翻页意图 */
const WHEEL_STEP = 42;

interface Geom {
  box: HTMLDivElement;
  cw: number;
  /** 距起点的距离 */
  dist: number;
  page: number;
  total: number;
  /** 往后翻时 scrollLeft 的符号 */
  dir: 1 | -1;
}

export function usePaging(
  boxRef: RefObject<HTMLDivElement | null>,
  on: boolean,
  /** 版式签名：字号/行高/纸宽一变，叶数与位置全部重算 */
  layoutSig = ''
) {
  const [view, setView] = useState({ page: 1, total: 1 });
  const pageRef = useRef(1);
  /** 往后翻时 scrollLeft 的符号：-1 = 起点在 max（Chrome/Edge/Safari），+1 = 起点在 0（负值系） */
  const axis = useRef<1 | -1 | null>(null);
  const lastTurn = useRef(0);
  const acc = useRef(0);

  /** 只在正文已撑出横向滚动时探一次，探完立刻把位置写回去 */
  const detect = (box: HTMLDivElement) => {
    if (axis.current !== null || box.scrollWidth <= box.clientWidth + 8) return;
    const at = box.scrollLeft;
    box.scrollLeft = -1;
    axis.current = box.scrollLeft < 0 ? 1 : -1;
    box.scrollLeft = at;
  };

  const geom = useCallback((): Geom | null => {
    const box = boxRef.current;
    if (!box) return null;
    detect(box);
    const cw = box.clientWidth || 1;
    const sw = box.scrollWidth || cw;
    const max = Math.max(0, sw - cw);
    const abs = Math.abs(box.scrollLeft);
    const dir: 1 | -1 = axis.current ?? -1;
    const dist = Math.min(max, dir === -1 ? max - abs : abs);
    const total = Math.max(1, Math.ceil(sw / cw));
    const page = Math.min(total, Math.max(1, Math.round(dist / cw) + 1));
    return { box, cw, dist, page, total, dir };
  }, [boxRef]);

  const measure = useCallback(() => {
    const g = geom();
    if (!g) return;
    pageRef.current = g.page;
    setView((v) => (v.page === g.page && v.total === g.total ? v : { page: g.page, total: g.total }));
  }, [geom]);

  const go = useCallback(
    (d: number) => {
      const g = geom();
      if (!g) return;
      const next = Math.min(g.total, Math.max(1, pageRef.current + d));
      if (next === pageRef.current) return;
      pageRef.current = next;
      setView((v) => ({ ...v, page: next }));
      const delta = (next - 1) * g.cw - g.dist;
      g.box.scrollBy({ left: g.dir * delta, behavior: 'smooth' });
    },
    [geom]
  );

  /** 把当前位置吸附到最近的叶起点：从书目回来时停在半叶会露出两页的半截字 */
  const snap = useCallback(() => {
    const g = geom();
    if (!g) return;
    // 用 floor 而不是 round：宁可留在包含锚点段的那一叶，也不把它顶到下一叶
    const p = Math.min(g.total, Math.floor(g.dist / g.cw + 0.02) + 1);
    const delta = (p - 1) * g.cw - g.dist;
    pageRef.current = p;
    setView((v) => (v.page === p ? v : { ...v, page: p }));
    if (Math.abs(delta) < 1) return;
    g.box.scrollBy({ left: g.dir * delta });
  }, [geom]);

  useEffect(() => {
    if (!on) return;
    const box = boxRef.current;
    if (!box) return;

    let timer = 0;
    const onScroll = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(measure, 130);
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      // 触控板本来就有横向分量时交给浏览器，避免双倍速
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      const now = Date.now();
      if (now - lastTurn.current < WHEEL_GAP) {
        acc.current = 0;
        return;
      }
      acc.current += e.deltaY;
      if (Math.abs(acc.current) < WHEEL_STEP) return;
      lastTurn.current = now;
      const d = acc.current > 0 ? 1 : -1;
      acc.current = 0;
      go(d);
    };

    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (/^(INPUT|TEXTAREA)$/.test(t.tagName) || t.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        go(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        go(-1);
      }
    };

    box.addEventListener('scroll', onScroll, { passive: true });
    box.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKey);
    measure();
    // 正文是异步到的，内容落定后再量两次；最后把位置对齐到整叶
    const t1 = window.setTimeout(measure, 80);
    const t2 = window.setTimeout(measure, 420);
    const t3 = window.setTimeout(() => {
      measure();
      snap();
    }, 700);

    return () => {
      axis.current = null;
      window.clearTimeout(timer);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      box.removeEventListener('scroll', onScroll);
      box.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
    };
  }, [on, boxRef, go, measure, snap, layoutSig]);

  return { page: view.page, total: view.total, go, measure };
}