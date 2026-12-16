/** 书目页：一书之封面、题解、卷目 */
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, CircleDot } from 'lucide-react';
import { CAT_META, fmtNum, juanLabel, type Book } from '@all-history/shared';
import { api } from '@/lib/api';
import { BOOK } from '@/lib/constants';
import { usePrefs } from '@/stores/prefs';
import { Book3D } from '@/components/Book3D';
import { JuanGrid } from '@/components/book/JuanGrid';
import { Badge, Skeleton } from '@/components/ui/primitives';
import { MOBILE_QUERY, useMediaQuery } from '@/hooks/useMediaQuery';

export default function BookPage() {
  const { slug = '' } = useParams();
  const nav = useNavigate();
  const mobile = useMediaQuery(MOBILE_QUERY);
  const { data, isLoading, error } = useQuery({ queryKey: ['book', slug], queryFn: () => api.book(slug) });
  const last = usePrefs((s) => s.last);
  const done = usePrefs((s) => s.annotations.filter((a) => a.book === slug).length);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1400px] px-5 py-16">
        <Skeleton className="h-[240px] w-full" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-lg px-6 py-24">
        <p className="font-kai text-[16px] text-paper-hi">没有这部书</p>
        <p className="mt-3 font-sans text-[12px] text-paper-dim">{(error as Error)?.message}</p>
        <Link to="/" className="mt-6 inline-block border-b border-paper/30 font-sans text-[12px] text-paper/82">
          回书架
        </Link>
      </div>
    );
  }

  const first = data.juanList[0]?.no ?? 1;
  const resume = last?.book === slug ? last.juan : null;
  const target = resume ?? first;

  /** 库内一卷正文都没有：这类书只能当"存目"看，不能假装点得进去 */
  const empty = (data.done ?? 0) === 0;
  /** 有源路径就能现抓；连 ref 都没有的，连目录都补不出来 */
  const noSource = !data.ref;
  const tryFetch = empty && !noSource;

  /** 有站内历史就回退（书架那边会恢复滚动位置），直接打开本书时才回首页 */
  const backToShelf = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) nav(-1);
    else nav('/');
  };

  return (
    <div className="mx-auto max-w-[1400px] px-5">
      <div className="py-5">
        <button
          type="button"
          onClick={backToShelf}
          className="inline-flex items-center gap-1.5 font-sans text-[11px] tracking-[.14em] text-paper-dim transition-colors hover:text-paper/80"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          书架
        </button>
      </div>

      <section className="flex flex-col gap-6 border-b border-line-p pb-10 sm:gap-8 md:flex-row md:items-start">
        <div className="shrink-0 pt-2">
          <Book3D
            book={{ ...(data as Book) }}
            w={mobile ? BOOK.mobileW + 16 : BOOK.w + 22}
            h={mobile ? BOOK.mobileH + 24 : BOOK.h + 32}
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Badge tone="zhu">第{CAT_META[data.cat]?.idx ?? '—'}函 · {data.cat}</Badge>
            <Badge>{data.dyn}</Badge>
            {empty && (
              <Badge tone="mute">{noSource ? '存目 · 仅书目' : '存目 · 正文按需抓取'}</Badge>
            )}
          </div>

          <h1 className="font-kai text-[clamp(30px,4.6vw,46px)] leading-tight tracking-[.12em] text-paper-hi">
            {data.name}
          </h1>
          <p className="mt-2 font-serif text-[13px] text-paper-dim">
            {data.author || '佚名'}　·　{data.era || data.dyn}
          </p>

          <dl className="mt-6 flex flex-wrap gap-x-7 gap-y-3 sm:gap-x-10">
            {[
              ['卷', fmtNum(data.juan)],
              ['已录', fmtNum(data.done)],
              ['字数', fmtNum(data.chars)],
              ['我的批注', done ? String(done) : '—']
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="font-sans text-[9.5px] tracking-[.18em] text-paper-mute">{k}</dt>
                <dd className="mt-0.5 font-serif text-[17px] tabular-nums text-paper/85">{v}</dd>
              </div>
            ))}
          </dl>

          {data.note && (
            <p className="mt-6 max-w-[640px] border-l-2 border-zhu/40 pl-3 font-serif text-[12.5px] leading-[1.9] text-paper/72">
              {data.note}
            </p>
          )}

          <div className="mt-7 flex flex-wrap items-center gap-3">
            {empty && noSource ? (
              <>
                <span className="inline-flex items-center gap-2 border border-line-p px-4 py-2.5 font-sans text-[11.5px] tracking-[.14em] text-paper-mute">
                  <CircleDot className="h-3 w-3" />
                  本库仅存目，暂时无可读正文
                </span>
                <Link
                  to="/"
                  className="inline-flex items-center gap-2 px-4 py-2.5 font-sans text-[11.5px] tracking-[.12em] text-paper/72 transition-colors hover:text-paper-hi"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  回书架换一本
                </Link>
              </>
            ) : (
              <>
                <button
                  onClick={() => nav(`/book/${slug}/${target}`)}
                  className="group inline-flex items-center gap-2 bg-paper-hi px-5 py-2.5 font-sans text-[12px] tracking-[.14em] text-ink transition-transform hover:-translate-y-px"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  {tryFetch ? '试着抓第 1 卷' : resume ? `续读 ${juanLabel(resume)}` : '从头读起'}
                </button>
                <button
                  onClick={() => nav(`/book/${slug}/${first}`)}
                  className="inline-flex items-center gap-2 border border-line-p px-4 py-2.5 font-sans text-[11.5px] tracking-[.12em] text-paper/72 transition-colors hover:border-paper/35 hover:text-paper"
                >
                  <CircleDot className="h-3 w-3" />
                  {juanLabel(first)}
                </button>
                {tryFetch && (
                  <span className="font-serif text-[11.5px] text-paper-mute">
                    目录已备、正文未入库，打开时向后端要一次
                  </span>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      <div className="pt-8">
        <JuanGrid list={data.juanList} bookName={data.name} onGo={(no) => nav(`/book/${slug}/${no}`)} />
      </div>
    </div>
  );
}