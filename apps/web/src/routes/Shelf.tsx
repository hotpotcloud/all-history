/** 书架首页：卷首 + 朝代轴 + 函目 + 书墙 */
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowRight, CornerDownRight, Library } from 'lucide-react';
import { CAT_ORDER, DYNAXIS, fmtNum, spanOf, type Book, type Cat } from '@all-history/shared';
import { api } from '@/lib/api';
import { TOTAL_JUAN } from '@/lib/constants';
import { DynastyAxis } from '@/components/DynastyAxis';
import { CaseSection } from '@/components/CaseSection';
import { Skeleton } from '@/components/ui/primitives';
import { usePrefs } from '@/stores/prefs';
import { cn } from '@/lib/utils';

export default function Shelf() {
  const { data, isLoading, error } = useQuery({ queryKey: ['books'], queryFn: api.books });
  const [dyn, setDyn] = useState<string | null>(null);
  const last = usePrefs((s) => s.last);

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

  return (
    <div className="mx-auto max-w-[1400px] px-5">
      {/* ── 卷首 ── */}
      <section className="grid gap-10 py-12 lg:grid-cols-[1fr_auto] lg:items-end lg:py-16">
        <div>
          <div className="mb-5 flex items-center gap-3">
            <span className="h-px w-10 bg-zhu/70" />
            <span className="font-sans text-[10px] tracking-[.42em] text-paper/38">
              TWENTY-FOUR HISTORIES
            </span>
          </div>
          <h1 className="font-kai text-[clamp(38px,7vw,72px)] leading-[1.02] tracking-[.16em] text-paper-hi">
            全史库
          </h1>
          <p className="mt-5 max-w-[620px] font-serif text-[13.5px] leading-[2.1] text-paper/52">
            以二十四史为骨，旁收编年、纪事本末、政书、地理，下及演义、小说、志怪与民国史著。
            共 <b className="font-normal text-paper/85">{stats?.books ?? '—'}</b> 部、标称
            <b className="font-normal text-paper/85"> {fmtNum(TOTAL_JUAN)}</b> 卷，已入库
            <b className="font-normal text-paper/85"> {fmtNum(stats?.juan)}</b> 卷；
            正文由自建后端统一抓取、清洗、落库，前端只读接口，不内嵌任何文本。
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/book/songshi"
              className="group inline-flex items-center gap-2 bg-zhu/16 px-5 py-2.5 font-sans text-[12px] tracking-[.16em] text-paper-hi ring-1 ring-zhu/50 transition-colors hover:bg-zhu/30"
            >
              从《宋史》读起
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
            {last && (
              <Link
                to={`/book/${last.book}/${last.juan}`}
                className="group inline-flex max-w-full items-center gap-2 border border-line-p px-4 py-2.5 font-sans text-[11.5px] tracking-[.1em] text-paper/60 transition-colors hover:border-paper/35 hover:text-paper"
              >
                <CornerDownRight className="h-3.5 w-3.5 shrink-0 text-zhu/80" />
                <span className="shrink-0 text-paper/35">续读</span>
                <span className="truncate font-kai text-[12.5px] text-paper/85">
                  {last.juanTitle || `卷${last.juan}`}
                </span>
              </Link>
            )}
          </div>
        </div>

        {/* 库况：把统计做成刻度表，而不是四个大数字 */}
        <dl className="grid grid-cols-2 gap-x-10 gap-y-5 border-l border-line-p pl-6 lg:grid-cols-1 lg:pl-10">
          {[
            ['部', stats?.books],
            ['卷 · 已录', stats?.juan],
            ['篇 · 段落', stats?.blocks],
            ['字', stats?.chars]
          ].map(([k, v]) => (
            <div key={k as string} className="min-w-[104px]">
              <dt className="font-sans text-[9.5px] tracking-[.2em] text-paper/32">{k}</dt>
              <dd className="mt-1 font-serif text-[21px] tabular-nums leading-none text-paper-hi/92">
                {v == null ? '—' : fmtNum(v as number)}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ── 朝代轴 ── */}
      <div className="border-y border-line-p py-4">
        <DynastyAxis books={books} active={dyn} onPick={setDyn} />
      </div>

      {/* ── 函目 ── */}
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-2 py-5">
        <Library className="mr-1 h-3.5 w-3.5 text-paper/28" />
        {CAT_ORDER.map((c) => {
          const n = byCat.get(c)?.length ?? 0;
          if (!n) return null;
          return (
            <a
              key={c}
              href={`#case-${c}`}
              className="group flex items-baseline gap-1.5 px-2 py-1 transition-colors hover:bg-paper/[.06]"
            >
              <span className="font-kai text-[13px] tracking-[.12em] text-paper/62 group-hover:text-paper-hi">
                {c}
              </span>
              <span className="font-sans text-[9px] tabular-nums text-paper/25">{n}</span>
            </a>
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
        <div className="my-16 border border-zhu/40 bg-zhu/[.06] p-6">
          <p className="font-kai text-[15px] tracking-wide text-paper-hi">书目没能取回来</p>
          <p className="mt-2 font-sans text-[12px] leading-relaxed text-paper/50">
            {(error as Error).message}
          </p>
          <p className="mt-3 font-sans text-[11.5px] leading-relaxed text-paper/35">
            请确认后端已在 8787 端口运行：<code className="text-paper/60">npm run dev -w @all-history/api</code>
          </p>
        </div>
      )}

      {!isLoading && !error && (
        <div className="space-y-14 pb-20">
          {cases.map((c) => (
            <CaseSection key={c} cat={c} books={byCat.get(c)!} />
          ))}
          {!cases.length && (
            <p className="py-20 text-center font-kai text-[14px] tracking-[.2em] text-paper/35">
              此代暂无藏书
            </p>
          )}
        </div>
      )}

      <footer className="border-t border-line-p py-8 font-sans text-[10.5px] leading-[1.9] tracking-wide text-paper/28">
        <p>正文为公有领域古籍，标点与分段取自公开整理本，仅供个人研读。</p>
        <p>
          数据源：中国古典文学网 · 汉典古籍 · 虚阁。「存目」表示书目已备、正文按需抓取。
        </p>
      </footer>
    </div>
  );
}