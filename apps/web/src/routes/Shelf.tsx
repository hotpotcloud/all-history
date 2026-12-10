/** 书架首页：卷首 + 朝代轴 + 函目 + 书墙 */
import { useCallback, useMemo, type CSSProperties } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CornerDownRight, Library, Shuffle } from 'lucide-react';
import { CAT_ORDER, DYNAXIS, fmtNum, spanOf, type Book, type Cat } from '@all-history/shared';
import { api } from '@/lib/api';
import { GRAIN, TOTAL_JUAN } from '@/lib/constants';
import { DynastyAxis } from '@/components/DynastyAxis';
import { CaseSection } from '@/components/CaseSection';
import { Skeleton } from '@/components/ui/primitives';
import { usePrefs } from '@/stores/prefs';
import { useScrollRestore } from '@/hooks/useScrollRestore';
import { EASE, springSoft, tapScale } from '@/lib/motion';
import { cn } from '@/lib/utils';

/** 卷首与统计的进场：先标题，再提要，最后行动 */
const rise = (delay: number) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, ease: EASE, delay }
});

export default function Shelf() {
  const { data, isLoading, error } = useQuery({ queryKey: ['books'], queryFn: api.books });
  const loc = useLocation();
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  /** 朝代筛选写进 URL：从书页返回时筛选状态与滚动位置一起回来 */
  const dyn = sp.get('dyn');
  const setDyn = useCallback(
    (d: string | null) => {
      const next = new URLSearchParams(sp);
      if (d) next.set('dyn', d);
      else next.delete('dyn');
      setSp(next, { replace: true });
    },
    [sp, setSp]
  );
  const last = usePrefs((s) => s.last);

  useScrollRestore(loc.pathname + loc.search, !isLoading);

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

  const byCat = useMemo(() => {
    const m = new Map<Cat, Book[]>();
    for (const b of hit) {
      const arr = m.get(b.cat) ?? [];
      arr.push(b);
      m.set(b.cat, arr);
    }
    return m;
  }, [hit]);

  const cases = CAT_ORDER.filter((c) => (byCat.get(c)?.length ?? 0) > 0);

  /** 随手一册：从当前筛选结果里随机抽一部，给浏览加点意外 */
  const pickRandom = useCallback(() => {
    if (!hit.length) return;
    const b = hit[Math.floor(Math.random() * hit.length)];
    nav(`/book/${b.slug}`);
  }, [hit, nav]);

  return (
    <div
      className="paper-grain relative mx-auto max-w-[1400px] px-5"
      style={{ '--grain-op': GRAIN.shelf, '--grain-blend': 'soft-light' } as CSSProperties}
    >
      {/* ── 卷首 ── */}
      <section className="grid gap-8 py-8 sm:gap-10 sm:py-12 lg:grid-cols-[1fr_auto] lg:items-end lg:py-16">
        <div>
          <motion.div {...rise(0)} className="mb-5 flex items-center gap-3">
            <motion.span
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.6, ease: EASE, delay: 0.05 }}
              className="h-px w-10 origin-left bg-zhu-lit/80"
            />
            <span className="font-sans text-[10px] tracking-[.42em] text-paper-dim">
              TWENTY-FOUR HISTORIES
            </span>
          </motion.div>

          <motion.h1
            {...rise(0.08)}
            className="font-kai text-[clamp(38px,7vw,72px)] leading-[1.02] tracking-[.16em] text-paper-hi"
          >
            全史库
          </motion.h1>

          <motion.p
            {...rise(0.16)}
            className="mt-5 max-w-[620px] font-serif text-[13.5px] leading-[2.1] text-paper/72"
          >
            以二十四史为骨，旁收编年、纪事本末、政书、地理，下及演义、小说、志怪与民国史著。
            共 <b className="font-normal text-paper-hi">{stats?.books ?? '—'}</b> 部、标称
            <b className="font-normal text-paper-hi"> {fmtNum(TOTAL_JUAN)}</b> 卷，已入库
            <b className="font-normal text-paper-hi"> {fmtNum(stats?.juan)}</b> 卷；
            正文由自建后端统一抓取、清洗、落库，前端只读接口，不内嵌任何文本。
          </motion.p>

          <motion.div {...rise(0.24)} className="mt-8 flex flex-wrap items-center gap-3">
            <motion.div whileHover={{ y: -2 }} whileTap={tapScale} transition={springSoft}>
              <Link
                to="/book/songshi"
                className="group inline-flex items-center gap-2 bg-zhu/22 px-5 py-2.5 font-sans text-[12px] tracking-[.16em] text-paper-hi ring-1 ring-zhu/55 transition-colors hover:bg-zhu/35"
              >
                从《宋史》读起
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </motion.div>

            {last && (
              <motion.div whileHover={{ y: -2 }} whileTap={tapScale} transition={springSoft}>
                <Link
                  to={`/book/${last.book}/${last.juan}`}
                  className="group inline-flex max-w-full items-center gap-2 border border-line-p px-4 py-2.5 font-sans text-[11.5px] tracking-[.1em] text-paper/75 transition-colors hover:border-paper/40 hover:text-paper-hi"
                >
                  <CornerDownRight className="h-3.5 w-3.5 shrink-0 text-zhu-lit" />
                  <span className="shrink-0 text-paper-mute">续读</span>
                  <span className="truncate font-kai text-[12.5px] text-paper-hi">
                    {last.juanTitle || `卷${last.juan}`}
                  </span>
                </Link>
              </motion.div>
            )}

            <motion.button
              type="button"
              onClick={pickRandom}
              whileHover={{ y: -2 }}
              whileTap={tapScale}
              transition={springSoft}
              className="inline-flex items-center gap-2 border border-line-p px-4 py-2.5 font-sans text-[11.5px] tracking-[.1em] text-paper/75 transition-colors hover:border-paper/40 hover:text-paper-hi"
            >
              <Shuffle className="h-3.5 w-3.5 text-zhu-lit" />
              随手一册
            </motion.button>
          </motion.div>
        </div>

        {/* 库况：刻度表 */}
        <dl className="grid grid-cols-2 gap-x-10 gap-y-5 border-l border-line-p pl-6 lg:grid-cols-1 lg:pl-10">
          {[
            ['部', stats?.books],
            ['卷 · 已录', stats?.juan],
            ['篇 · 段落', stats?.blocks],
            ['字', stats?.chars]
          ].map(([k, v], i) => (
            <motion.div
              key={k as string}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.45, ease: EASE, delay: 0.2 + i * 0.07 }}
              className="min-w-[104px]"
            >
              <dt className="font-sans text-[9.5px] tracking-[.2em] text-paper-dim">{k}</dt>
              <dd className="mt-1 font-serif text-[21px] tabular-nums leading-none text-paper-hi">
                {v == null ? '—' : fmtNum(v as number)}
              </dd>
            </motion.div>
          ))}
        </dl>
      </section>

      {/* ── 朝代轴 ── */}
      <div className="border-y border-line-p py-4">
        <DynastyAxis books={books} active={dyn} onPick={setDyn} />
      </div>

      {/* ── 函目：手机横向滑动，桌面换行 ── */}
      <div className="no-scrollbar -mx-5 flex items-center gap-1.5 overflow-x-auto px-5 py-5 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
        <Library className="mr-1 h-3.5 w-3.5 shrink-0 text-paper-mute" />
        {CAT_ORDER.map((c) => {
          const n = byCat.get(c)?.length ?? 0;
          if (!n) return null;
          return (
            <motion.a
              key={c}
              href={`#case-${c}`}
              whileHover={{ y: -2 }}
              whileTap={tapScale}
              transition={springSoft}
              className="group flex shrink-0 items-baseline gap-1.5 whitespace-nowrap px-2 py-1 transition-colors hover:bg-paper/[.07]"
            >
              <span className="font-kai text-[13px] tracking-[.12em] text-paper/80 group-hover:text-paper-hi">
                {c}
              </span>
              <span className="font-sans text-[9px] tabular-nums text-paper-mute">{n}</span>
            </motion.a>
          );
        })}
      </div>

      {/* ── 书墙 ── */}
      {isLoading && (
        <div className="grid grid-cols-3 gap-6 py-10 sm:grid-cols-5 lg:grid-cols-7">
          {Array.from({ length: 14 }).map((_, i) => (
            <Skeleton key={i} className="h-[188px] w-[132px]" />
          ))}
        </div>
      )}

      {error && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: EASE }}
          className="my-16 border border-zhu/45 bg-zhu/[.07] p-6"
        >
          <p className="font-kai text-[15px] tracking-wide text-paper-hi">书目没能取回来</p>
          <p className="mt-2 font-sans text-[12px] leading-relaxed text-paper/82">
            {(error as Error).message}
          </p>
          <p className="mt-3 font-sans text-[11.5px] leading-relaxed text-paper-mute">
            请确认后端已在 8787 端口运行：<code className="text-paper/80">npm run dev -w @all-history/api</code>
          </p>
        </motion.div>
      )}

      {!isLoading && !error && (
        <div key={dyn ?? 'all'} className="space-y-10 pb-16 sm:space-y-14 sm:pb-20">
          {cases.map((c) => (
            <CaseSection key={c} cat={c} books={byCat.get(c)!} lastBook={last?.book} />
          ))}
          {!cases.length && (
            <p className="py-20 text-center font-kai text-[14px] tracking-[.2em] text-paper/72">
              此代暂无藏书
            </p>
          )}
        </div>
      )}

      <footer className="border-t border-line-p py-8 font-sans text-[10.5px] leading-[1.9] tracking-wide text-paper-mute">
        <p>正文为公有领域古籍，标点与分段取自公开整理本，仅供个人研读。</p>
        <p>数据源：中国古典文学网 · 汉典古籍 · 虚阁。「存目」表示书目已备、正文按需抓取。</p>
      </footer>
    </div>
  );
}