/**
 * 书脊墙（REQ-054）：把全库 177 部压成一面墙，一屏看完。
 * 宽度与高度都按卷数走对数，所以《施公案》真的更厚更高。
 * 关键：整体按容器宽度自适应缩放（fit），否则 177 根椎子要横滑 400px 才看得完。
 * 墙本身不排字——书脊只有形与色，认书交给悬停卡；动效用 CSS，参数取自 SPINE。
 */
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Book, Cat } from '@all-history/shared';
import { CAT_ORDER, fmtNum, shelfSort } from '@all-history/shared';
import { CAT_TINT, SHADOW, SPINE } from '@/lib/constants';
import { DUR, EASE, springSoft } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { NAME_MIN_W, spineFont, spineH, spineW } from './spine';
import { CatRuler, WallHint, type RulerItem } from './CatRuler';

const tintOf = (c: Cat | string) => CAT_TINT[c] ?? '#7A5236';

/** #A6392F → rgba(166,57,47,a)：整条书脊按函上色，墙面才会出现十五道色带 */
function alpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/** 低于这个容器宽就不强行挤一屏：手机上一屏 177 根太细，宁可横滑 */
const FIT_MIN_W = 900;

/** 抽书动效时长（ms）；比它晚一点再跳转，动画才看得见 */
const PULL_MS = SPINE.ms - 20;

const Spine = memo(function Spine({
  book,
  w,
  h,
  hot,
  last,
  i,
  onEnter,
  onLeave,
  onOpen
}: {
  book: Book;
  w: number;
  h: number;
  hot: boolean;
  last: boolean;
  i: number;
  onEnter: (e: { currentTarget: HTMLElement }, b: Book) => void;
  onLeave: () => void;
  onOpen: (b: Book) => void;
}) {
  const empty = !book.done;
  const t = tintOf(book.cat);
  /** 点下去先把这本书从架上抽出来，再进阅读页：手感比直接跳转更像"拿书" */
  const [pulling, setPulling] = useState(false);
  const pull = () => {
    if (pulling) return;
    setPulling(true);
    window.setTimeout(() => onOpen(book), PULL_MS);
  };
  return (
    <button
      type="button"
      onMouseEnter={(e) => onEnter(e, book)}
      onMouseLeave={onLeave}
      onFocus={(e) => onEnter(e, book)}
      onBlur={onLeave}
      onClick={pull}
      aria-label={`${book.name} · ${book.author} · ${book.juan} 卷`}
      className={cn(
        'relative shrink-0 cursor-pointer rounded-t-[1px] outline-none focus-visible:ring-1 focus-visible:ring-paper/70',
        pulling ? 'spine-pull' : 'spine-in'
      )}
      style={{
        width: w,
        height: h,
        animationDelay: pulling ? '0s' : `${Math.min(i * SPINE.riseStep, SPINE.riseCap)}s`,
        transitionProperty: 'transform, box-shadow, filter',
        transitionDuration: `${SPINE.ms}ms`,
        transitionTimingFunction: SPINE.ease,
        transform: hot ? `translateY(-${SPINE.lift}px)` : 'translateY(0)',
        zIndex: hot ? 6 : undefined,
        background: empty
          ? `linear-gradient(90deg, ${alpha(t, 0.10)} 0%, ${alpha(t, 0.19)} 45%, ${alpha(t, 0.105)} 100%)`
          : `linear-gradient(90deg, ${alpha(t, 0.18)} 0%, ${alpha(t, 0.55)} 42%, ${alpha(t, 0.21)} 100%)`,
        boxShadow: hot
          ? '0 0 0 1px rgba(231,223,208,.42), 0 10px 24px rgba(0,0,0,.52)'
          : 'inset 0 1px 0 rgba(255,255,255,.07), 0 1px 2px rgba(0,0,0,.34)'
      }}
    >
      {/* 书脊头顶的一线光，压住整条色带不至于发闷 */}
      <span className="absolute inset-x-0 top-0 h-[1px]" style={{ background: 'rgba(255,255,255,.30)' }} />
      {!empty && (
        <span
          className="absolute inset-x-0 bottom-0 h-[10px]"
          style={{ background: 'linear-gradient(to top, rgba(201,168,124,.26), rgba(201,168,124,0))' }}
        />
      )}
      {w >= NAME_MIN_W && (
        <span
          className="spine-text absolute left-1/2 top-[14px] -translate-x-1/2 select-none whitespace-nowrap text-paper/[.62]"
          style={{ fontSize: spineFont(book.name) }}
        >
          {book.name.replace(/[《》]/g, '')}
        </span>
      )}
      {last && <span className="absolute inset-x-0 bottom-0 h-[3px] bg-zhu-lit" />}
    </button>
  );
});

export function SpineWall({
  books,
  activeCat,
  onPickCat,
  onOpen,
  lastBook
}: {
  books: Book[];
  activeCat: string | null;
  onPickCat: (c: string | null) => void;
  onOpen: (b: Book) => void;
  lastBook?: string;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [hot, setHot] = useState<{ book: Book; x: number; y: number } | null>(null);
  const [boxW, setBoxW] = useState(0);
  /** 标尺悬停时指到哪一函，墙上就亮哪一函 */
  const [peekCat, setPeekCat] = useState<string | null>(null);

  /** 量容器宽：fit 全在这里算，标尺与墙共用同一个比例，才不会错位 */
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBoxW(el.clientWidth));
    ro.observe(el);
    setBoxW(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const maxJuan = useMemo(() => Math.max(1, ...books.map((b) => b.juan || 1)), [books]);

  const groups = useMemo(() => {
    const m = new Map<Cat, Book[]>();
    for (const b of books) {
      const arr = m.get(b.cat) ?? [];
      arr.push(b);
      m.set(b.cat, arr);
    }
    return CAT_ORDER.filter((c) => m.has(c)).map((c) => ({ cat: c, books: [...m.get(c)!].sort(shelfSort) }));
  }, [books]);

  /** fit：把墙的总宽压进容器；手机端（<900）不压，宁可横滑 */
  const fit = useMemo(() => {
    if (!boxW || boxW < FIT_MIN_W || !groups.length) return 1;
    const sumW = groups.reduce((s, g) => s + g.books.reduce((a, b) => a + spineW(b.juan, maxJuan), 0), 0);
    const nGap = groups.reduce((s, g) => s + Math.max(0, g.books.length - 1), 0);
    const total = sumW + nGap * SPINE.gap + (groups.length - 1) * SPINE.caseGap;
    return Math.min(1.5, Math.max(0.62, boxW / total));
  }, [boxW, groups, maxJuan]);

  const gap = Math.max(1, SPINE.gap * fit);
  const caseGap = Math.max(3, SPINE.caseGap * fit);

  const ruler: RulerItem[] = useMemo(
    () =>
      groups.map((g) => ({
        cat: g.cat,
        count: g.books.length,
        juan: g.books.reduce((s, b) => s + (b.juan || 0), 0),
        w: g.books.reduce((s, b) => s + spineW(b.juan, maxJuan) * fit, 0) + Math.max(0, g.books.length - 1) * gap
      })),
    [groups, maxJuan, fit, gap]
  );

  /** 卡高：封面 + 上下 padding，用来把卡夹在墙里，避免顶到上方的朝代轴 */
const CARD_H = Math.round(SPINE.cardCoverW * 1.42) + 24;

  const enter = useCallback((e: { currentTarget: HTMLElement }, b: Book) => {
    const box = boxRef.current;
    if (!box) return;
    const r = box.getBoundingClientRect();
    const sr = e.currentTarget.getBoundingClientRect();
    const x = sr.left - r.left + box.scrollLeft;
    // 优先摆到书脊右侧，右边放不下就翻到左侧：卡永远挨着那本书，不会飘到别处
    const right = x + sr.width + 10;
    const left = right + SPINE.cardW <= r.width - 4 ? right : Math.max(4, x - SPINE.cardW - 10);
    const y = Math.min(Math.max(2, sr.top - r.top - 10), Math.max(2, SPINE.hMax - CARD_H));
    setHot({ book: b, x: left, y });
  }, []);

  const leave = useCallback(() => setHot(null), []);

  const idxBase = useMemo(() => {
    const starts: number[] = [];
    let acc = 0;
    for (const g of groups) {
      starts.push(acc);
      acc += g.books.length;
    }
    return starts;
  }, [groups]);

  const focused = activeCat;

  return (
    <div
      className="relative"
      style={{ ['--spine-rise-ms' as string]: `${SPINE.riseMs}ms`, ['--spine-pull-ms' as string]: `${SPINE.ms}ms` } as React.CSSProperties}
    >
      {/* 墙面：内凹的一格，书才像立在墙里 */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[300px] overflow-hidden"
        style={{
          background: 'linear-gradient(to bottom, rgba(6,16,26,.62) 0%, rgba(9,22,34,.30) 55%, rgba(9,22,34,0) 100%)',
          boxShadow: 'inset 0 22px 34px -22px rgba(0,0,0,.9), inset 0 -18px 26px -20px rgba(0,0,0,.7)'
        }}
      >
        {/* 射灯 */}
        <div
          className="absolute inset-x-0 -top-6 h-24"
          style={{ background: 'radial-gradient(56% 100% at 50% 0%, rgba(231,223,208,.13), rgba(231,223,208,0) 72%)' }}
        />
        {/* 左右渐隐，边缘的书不至于硬切；只做很薄一层，不然两头几本会被吃掉 */}
        <div
          className="pointer-events-none absolute inset-y-0 left-0"
          style={{
            width: SPINE.fade,
            background: 'linear-gradient(to right, rgba(9,22,34,.62), rgba(9,22,34,0))'
          }}
        />
        <div
          className="pointer-events-none absolute inset-y-0 right-0"
          style={{
            width: SPINE.fade,
            background: 'linear-gradient(to left, rgba(9,22,34,.62), rgba(9,22,34,0))'
          }}
        />
      </div>

      <div
        ref={boxRef}
        onScroll={leave}
        className="no-scrollbar relative overflow-x-auto overflow-y-hidden pb-1 pt-3"
      >
        <div className="flex min-w-max items-end" style={{ gap: caseGap }}>
          {groups.map((g, gi) => {
            const dim = focused ? (focused === g.cat ? 1 : 0.30) : peekCat ? (peekCat === g.cat ? 1 : 0.34) : 1;
            return (
              <div
                key={g.cat}
                className="relative flex items-end self-stretch"
                style={{ gap, opacity: dim, transition: `opacity ${SPINE.ms}ms ${SPINE.ease}` }}
              >
                {/* 函与函之间的分隔：看上去是十五格书架，而不是一堆柱子 */}
                {gi > 0 && (
                  <span
                    className="absolute bottom-0 top-0 w-px bg-paper/[.10]"
                    style={{ left: -caseGap / 2 }}
                  />
                )}
                {g.books.map((b, i) => (
                  <Spine
                    key={b.slug}
                    book={b}
                    w={spineW(b.juan, maxJuan) * fit}
                    h={spineH(b.juan, maxJuan, idxBase[gi] + i)}
                    hot={hot?.book.slug === b.slug}
                    last={b.slug === lastBook}
                    i={idxBase[gi] + i}
                    onEnter={enter}
                    onLeave={leave}
                    onOpen={onOpen}
                  />
                ))}
              </div>
            );
          })}
        </div>

        {/* 架板：一条亮沿 + 落影，书才有"立着"的重量 */}
        <div className="relative min-w-max">
          <div
            className="h-[3px] w-full"
            style={{ background: 'linear-gradient(to right, rgba(231,223,208,.10), rgba(231,223,208,.30) 30%, rgba(231,223,208,.30) 70%, rgba(231,223,208,.10))' }}
          />
          <div
            className="h-[26px] w-full"
            style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,.42), rgba(0,0,0,0))' }}
          />
        </div>
      </div>

      <CatRuler
        items={ruler}
        active={activeCat}
        onPick={onPickCat}
        gap={caseGap}
        onHover={(c) => setPeekCat(c)}
      />
      <WallHint total={books.length} focus={focused} />

      {/* 悬停卡：一份，跟着书脊走 */}
      <AnimatePresence>
        {hot && (
          <motion.div
            key={hot.book.slug}
            initial={{ opacity: 0, y: 10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98, transition: { duration: DUR.fast, ease: EASE } }}
            transition={springSoft}
            className="pointer-events-none absolute z-30 flex gap-3 bg-[#122534] p-3"
            style={{
              left: hot.x,
              top: hot.y,
              width: SPINE.cardW,
              boxShadow: '0 0 0 1px rgba(231,223,208,.18), ' + SHADOW.s2
            }}
          >
            <div
              className="relative shrink-0 overflow-hidden"
              style={{
                width: SPINE.cardCoverW,
                height: Math.round(SPINE.cardCoverW * 1.42),
                background: 'linear-gradient(135deg, #E9E1D1 0%, #DCD2BF 100%)'
              }}
            >
              <span className="absolute inset-x-0 top-0 h-[5px]" style={{ background: tintOf(hot.book.cat) }} />
              <span
                className="spine-text absolute left-1/2 top-2 -translate-x-1/2 font-kai text-[13px] tracking-[.14em] text-[#2A2620]"
                style={{ writingMode: 'vertical-rl' }}
              >
                {hot.book.name.replace(/[《》]/g, '')}
              </span>
              <span className="absolute bottom-1.5 right-1 font-sans text-[7.5px] tracking-widest text-[#6A6154]">
                {hot.book.dyn}
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate font-kai text-[15px] tracking-wide text-paper-hi">{hot.book.name}</p>
              <p className="mt-1 truncate font-sans text-[10px] text-paper/62">
                {hot.book.author || '佚名'} · {hot.book.dyn}
              </p>
              <p className="mt-2 font-sans text-[9.5px] tracking-[.12em] text-paper-mute">
                {hot.book.cat} · {fmtNum(hot.book.juan)} 卷
              </p>
              <p
                className="mt-0.5 font-sans text-[9.5px] tabular-nums tracking-[.08em]"
                style={{ color: hot.book.done ? '#C9A87C' : 'rgba(231,223,208,.42)' }}
              >
                {hot.book.done ? `已录 ${fmtNum(hot.book.done)} 卷` : '存目 · 未入库'}
              </p>
              <p className="mt-2 font-kai text-[10.5px] tracking-[.1em] text-zhu-lit">点脊进入 →</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}