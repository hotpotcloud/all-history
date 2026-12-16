/**
 * 书架首页（REQ-054 / REQ-056）：卷首收窄，主体是一面「书脊墙」——177 部一屏在目。
 * 浏览不靠长滚动：墙看全局，标尺聚焦某函，跳面板直达某本。
 */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CornerDownRight, Shuffle, X } from 'lucide-react';
import { CAT_META, DYNAXIS, fmtNum, shelfSort, spanOf, type Book, type Cat } from '@all-history/shared';
import { api } from '@/lib/api';
import { BOOK, CAT_TINT, GRAIN } from '@/lib/constants';
import { DynastyAxis } from '@/components/DynastyAxis';
import { Book3D } from '@/components/Book3D';
import { SpineWall } from '@/components/shelf/SpineWall';
import { JumpPanel } from '@/components/shelf/JumpPanel';
import { Skeleton } from '@/components/ui/primitives';
import { usePrefs } from '@/stores/prefs';
import { useScrollRestore } from '@/hooks/useScrollRestore';
import { DUR, EASE, springSoft, tapScale } from '@/lib/motion';
import { cn } from '@/lib/utils';

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, ease: EASE, delay }
});

/** 聚焦时先给三行，剩下的按需展开 */
const FOLD = 18;

export default function Shelf() {
  const { data, isLoading, error } = useQuery({ queryKey: ['books'], queryFn: api.books });
  const loc = useLocation();
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const last = usePrefs((s) => s.last);
  const [jump, setJump] = useState(false);
  const [more, setMore] = useState(false);

  const dyn = sp.get('dyn');
  const cat = sp.get('case');

  /** 朝代与函都写进 URL：从书页退回来时，筛选态与滚动位置一起复位 */
  const patch = useCallback(
    (k: string, v: string | null) => {
      const next = new URLSearchParams(sp);
      if (v) next.set(k, v);
      else next.delete(k);
      setSp(next, { replace: true });
    },
    [sp, setSp]
  );

  useScrollRestore(loc.pathname + loc.search, !isLoading);

  /** J 键开跳面板：不打字也能到书 */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.key === 'j' || e.key === 'J') {
        e.preventDefault();
        setJump(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const books = data?.books ?? [];
  const stats = data?.stats;

  const hit = useMemo(() => {
    if (!dyn) return books;
    const node = DYNAXIS.find(([l]) => l === dyn);
    if (!node) return books;
    const [, a, z] = node;
    return books.filter((b) => {
      const s = spanOf(b.dyn);
      return s ? s[0] <= z && s[1] >= a : false;
    });
  }, [books, dyn]);

  const focused = useMemo(() => {
    if (!cat) return [];
    return hit.filter((b) => b.cat === cat).sort(shelfSort);
  }, [hit, cat]);

  const pickRandom = useCallback(() => {
    if (!hit.length) return;
    nav(`/book/${hit[Math.floor(Math.random() * hit.length)].slug}`);
  }, [hit, nav]);

  /** 未聚焦时的推荐：不真随机，按偏移稳定取三册，换一批才挪 */
  const [seed, setSeed] = useState(0);
  const picks = useMemo(() => {
    const arr = books.filter((b) => b.done);
    if (arr.length < 3) return [];
    const step = Math.max(1, Math.floor(arr.length / 3));
    return [0, 1, 2].map((i) => arr[(seed * 5 + i * step) % arr.length]);
  }, [books, seed]);

  const shownCat = cat && focused.length ? (cat as Cat) : null;

  /** 点了标尺就把视角往下带一点，让刚展开的封面进画面；只滚一小段，墙和标尺仍在视线里。
   * 不能定时长猜：AnimatePresence 要先播旧的退场，新 section 才挂载，所以按帧等它出现。 */
  const focusCase = useCallback(
    (c: string | null) => {
      setMore(false);
      patch('case', c);
      if (!c) return;
      let tries = 0;
      const tick = () => {
        const el = document.querySelector<HTMLElement>('[data-case]');
        if (el) {
          /* 135 ≈ 顶栏下沿 + 标尺高度：滚完标尺完整露在顶栏下方，墙的残边刚好被顶栏吃掉，不留黑带 */
          const y = el.getBoundingClientRect().top + window.scrollY - 135;
          window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
          return;
        }
        if (tries++ < 60) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    },
    [patch]
  );

  return (
    <div
      className="paper-grain relative mx-auto max-w-[1400px] px-5"
      style={{ '--grain-op': GRAIN.shelf, '--grain-blend': 'soft-light' } as CSSProperties}
    >
      {/* ── 卷首：只留一屏内的高度，把版面让给墙 ── */}
      <section className="grid gap-6 pb-6 pt-7 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <div className="mb-3 flex items-center gap-3">
            <motion.span
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.55, ease: EASE }}
              className="h-px w-8 origin-left bg-zhu-lit/80"
            />
            <span className="font-sans text-[9.5px] tracking-[.4em] text-paper-dim">TWENTY-FOUR HISTORIES</span>
          </div>

          <motion.h1
            {...rise(0.04)}
            className="font-kai text-[clamp(32px,4.4vw,48px)] leading-none tracking-[.16em] text-paper-hi"
          >
            全史库
          </motion.h1>

          <motion.p {...rise(0.1)} className="mt-3 max-w-[620px] font-serif text-[12.5px] leading-[1.95] text-paper/70">
            以二十四史为骨，旁收编年、纪事本末、政书、地理，下及演义、小说与民国史著。
          </motion.p>
        </div>

        {/* 右列：库况 + 动作 */}
        <motion.div {...rise(0.16)} className="flex flex-col gap-5 lg:items-end">
          <dl className="flex flex-wrap gap-x-7 gap-y-2">
            {[
              ['部', stats?.books],
              ['卷 · 已录', stats?.juan],
              ['篇 · 段落', stats?.blocks],
              ['字', stats?.chars]
            ].map(([k, v]) => (
              <div key={k as string} className="min-w-[54px]">
                <dt className="font-sans text-[9px] tracking-[.18em] text-paper-dim">{k}</dt>
                <dd className="mt-1 font-serif text-[17px] tabular-nums leading-none text-paper-hi">
                  {v == null ? '—' : fmtNum(v as number)}
                </dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-wrap items-center gap-2">
          <motion.button
            type="button"
            onClick={() => setJump(true)}
            whileHover={{ y: -2 }}
            whileTap={tapScale}
            transition={springSoft}
            className="group inline-flex items-center gap-2 bg-zhu/22 px-4 py-2.5 font-sans text-[11.5px] tracking-[.16em] text-paper-hi ring-1 ring-zhu/55 transition-colors hover:bg-zhu/35"
          >
            跳到某部
            <kbd className="ml-1 rounded-sm bg-paper/[.14] px-1.5 py-[1px] font-sans text-[9px] tracking-[.1em] text-paper/75">
              J
            </kbd>
          </motion.button>

          <motion.button
            type="button"
            onClick={pickRandom}
            whileHover={{ y: -2 }}
            whileTap={tapScale}
            transition={springSoft}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 font-sans text-[11.5px] tracking-[.1em] text-paper/75 ring-1 ring-line-p transition-colors hover:text-paper-hi"
          >
            <Shuffle className="h-3.5 w-3.5 text-zhu-lit" />
            随手一册
          </motion.button>

          {last && (
            <motion.div whileHover={{ y: -2 }} whileTap={tapScale} transition={springSoft}>
              <Link
                to={`/book/${last.book}/${last.juan}`}
                className="group inline-flex max-w-[240px] items-center gap-2 px-3.5 py-2.5 font-sans text-[11px] tracking-[.1em] text-paper/75 ring-1 ring-line-p transition-colors hover:text-paper-hi"
              >
                <CornerDownRight className="h-3.5 w-3.5 shrink-0 text-zhu-lit" />
                <span className="shrink-0 text-paper-mute">续读</span>
                <span className="truncate font-kai text-[12px] text-paper-hi">
                  {last.juanTitle || `卷${last.juan}`}
                </span>
              </Link>
            </motion.div>
          )}
          </div>
        </motion.div>
      </section>

      {/* ── 朝代轴 ── */}
      <div className="border-y border-line-p py-2.5">
        <DynastyAxis books={books} active={dyn} onPick={(d) => patch('dyn', d)} />
      </div>

      {/* ── 书脊墙 ── */}
      <section className="pt-6">
        {isLoading && (
          <div className="flex items-end gap-[3px] pb-10 pt-6">
            {Array.from({ length: 60 }).map((_, i) => (
              <Skeleton key={i} className="w-[6px]" style={{ height: 120 + ((i * 37) % 120) }} />
            ))}
          </div>
        )}

        {error && (
          <div className="my-12 border border-zhu/45 bg-zhu/[.07] p-6">
            <p className="font-kai text-[15px] tracking-wide text-paper-hi">书目没能取回来</p>
            <p className="mt-2 font-sans text-[12px] leading-relaxed text-paper/82">
              {(error as Error).message}
            </p>
            <p className="mt-3 font-sans text-[11.5px] leading-relaxed text-paper-mute">
              请确认后端已在 6167 端口运行：<code className="text-paper/80">npm run dev -w @all-history/api</code>
            </p>
          </div>
        )}

        {!isLoading && !error && hit.length > 0 && (
          <SpineWall
            books={hit}
            activeCat={cat}
            onPickCat={(c) => focusCase(c)}
            onOpen={(b) => nav(`/book/${b.slug}`)}
            lastBook={last?.book}
          />
        )}

        {!isLoading && !error && hit.length === 0 && (
          <p className="py-16 text-center font-kai text-[13px] tracking-[.2em] text-paper/70">此代暂无藏书</p>
        )}
      </section>

      {/* ── 聚焦区：点标尺才展开，不点就一直是一屏 ── */}
      <AnimatePresence mode="wait" initial={false}>
        {shownCat ? (
          <motion.section
            key={`case-${shownCat}`}
            data-case="1"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6, transition: { duration: DUR.fast } }}
            transition={{ duration: DUR.base, ease: EASE }}
            className="border-t border-line-p pt-6"
          >
            <div className="mb-5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span className="font-sans text-[9.5px] tracking-[.2em] text-zhu-lit">
                第{CAT_META[shownCat].idx}函
              </span>
              <h2 className="font-kai text-[20px] tracking-[.28em] text-paper-hi">{shownCat}</h2>
              <span className="font-sans text-[10.5px] text-paper-mute">
                {focused.length} 部 · {fmtNum(focused.reduce((s, b) => s + (b.juan || 0), 0))} 卷
              </span>
              <span className="hidden font-serif text-[11px] tracking-wide text-paper-dim sm:block">
                {CAT_META[shownCat].desc}
              </span>
              <button
                type="button"
                onClick={() => patch('case', null)}
                className="ml-auto inline-flex items-center gap-1 font-sans text-[10.5px] tracking-[.12em] text-paper-mute transition-colors hover:text-paper-hi"
              >
                <X className="h-3 w-3" />
                收起
              </button>
            </div>

            <div className="grid grid-cols-3 justify-items-center gap-x-3 gap-y-8 sm:grid-cols-4 sm:gap-x-5 lg:grid-cols-6">
              {(more ? focused : focused.slice(0, FOLD)).map((b, i) => (
                <Book3D
                  key={b.slug}
                  book={b}
                  index={i}
                  w={BOOK.w}
                  h={BOOK.h}
                  showDone
                  ribbon={b.slug === last?.book}
                  onClick={() => nav(`/book/${b.slug}`)}
                />
              ))}
            </div>

            {!more && focused.length > FOLD && (
              <button
                type="button"
                onClick={() => setMore(true)}
                className="mx-auto mt-8 block px-5 py-2.5 font-sans text-[11px] tracking-[.16em] text-paper/72 ring-1 ring-line-p transition-colors hover:text-paper-hi"
              >
                展开其余 {focused.length - FOLD} 部
              </button>
            )}
          </motion.section>
        ) : (
          <motion.section
            key="picks"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: DUR.fast } }}
            transition={{ duration: DUR.base, ease: EASE }}
            className="border-t border-line-p pt-6"
          >
            <div className="flex items-baseline gap-3">
              <span className="font-sans text-[9.5px] tracking-[.22em] text-paper-dim">不知读什么</span>
              <span className="font-serif text-[11px] text-paper-mute">先翻这三册，或按上方函目聚焦</span>
              <button
                type="button"
                onClick={() => setSeed((s) => s + 1)}
                className="ml-auto font-sans text-[10.5px] tracking-[.14em] text-paper-mute transition-colors hover:text-paper-hi"
              >
                换一批
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {picks.map((b) => (
                <motion.button
                  key={b.slug}
                  type="button"
                  onClick={() => nav(`/book/${b.slug}`)}
                  whileHover={{ y: -2 }}
                  whileTap={tapScale}
                  transition={springSoft}
                  className={cn(
                    'group flex items-start gap-3 p-3 text-left ring-1 ring-line-p transition-colors hover:bg-paper/[.05]'
                  )}
                >
                  <span
                    className="relative shrink-0 overflow-hidden"
                    style={{ width: 56, height: 80, background: 'linear-gradient(135deg, #E9E1D1 0%, #DCD2BF 100%)' }}
                  >
                    <span
                      className="absolute inset-x-0 top-0 h-[3px]"
                      style={{ background: CAT_TINT[b.cat] ?? '#7A5236' }}
                    />
                    <span className="spine-text absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-kai text-[9px] tracking-[.12em] text-[#2A2620]">
                      {b.name.replace(/[《》]/g, '')}
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-kai text-[14px] tracking-wide text-paper-hi">{b.name}</span>
                    <span className="mt-1 block truncate font-sans text-[10px] text-paper/60">
                      {b.author || '佚名'} · {b.dyn} · {fmtNum(b.juan)} 卷
                    </span>
                    <span className="mt-2 block font-serif text-[11px] leading-[1.7] text-paper/55">
                      {(b.note || CAT_META[b.cat].desc).slice(0, 34)}
                    </span>
                  </span>
                  <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-paper-mute transition-transform group-hover:translate-x-0.5" />
                </motion.button>
              ))}
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <footer className="mt-10 border-t border-line-p py-7 font-sans text-[10.5px] leading-[1.9] tracking-wide text-paper-mute">
        <p>正文为公有领域古籍，标点与分段取自公开整理本，仅供个人研读。</p>
        <p>数据源：中国古典文学网 · 汉典古籍 · 虚阁 · 殆知阁。「存目」表示书目已备、正文按需抓取。</p>
      </footer>

      <JumpPanel books={hit} open={jump} onClose={() => setJump(false)} onOpen={(b) => nav(`/book/${b.slug}`)} />
    </div>
  );
}