/** 批注簿：全库批注与书签，按书归拢，可跳回原处 */
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { juanLabel } from '@all-history/shared';
import { api } from '@/lib/api';
import { usePrefs } from '@/stores/prefs';
import { colorOf } from '@/lib/annotate';
import { ANNO_COLORS, NOTE_FILTERS, type AnnoKey } from '@/lib/constants';
import { cn } from '@/lib/utils';

export default function NotesPage() {
  const anns = usePrefs((s) => s.annotations);
  const bms = usePrefs((s) => s.bookmarks);
  const removeAnno = usePrefs((s) => s.removeAnnotation);
  const removeBm = usePrefs((s) => s.removeBookmark);
  const [filter, setFilter] = useState<(typeof NOTE_FILTERS)[number]>('全部');

  const { data } = useQuery({ queryKey: ['books'], queryFn: api.books });
  const nameOf = (slug: string) => data?.books.find((b) => b.slug === slug)?.name ?? slug;

  const shown = useMemo(
    () => (filter === '全部' ? anns : anns.filter((a) => colorOf(a.color).name === filter)),
    [anns, filter]
  );

  return (
    <div className="mx-auto max-w-[880px] px-5 py-12">
      <header className="border-b border-line-p pb-5">
        <h1 className="font-kai text-[26px] tracking-[.3em] text-paper-hi">批注簿</h1>
        <p className="mt-2 font-sans text-[11px] text-paper-mute">
          {anns.length} 条批注 · {bms.length} 枚书签，存于本机浏览器
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-1 py-4">
        {NOTE_FILTERS.map((f) => {
          const c = ANNO_COLORS.find((x) => x.name === f);
          return (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                'flex items-center gap-1.5 px-2.5 py-1 font-sans text-[11px] tracking-[.1em] transition-colors',
                filter === f ? 'bg-paper/[.09] text-paper-hi' : 'text-paper-mute hover:text-paper/75'
              )}
            >
              {c && <span className="h-1.5 w-1.5 rounded-full" style={{ background: c.dot }} />}
              {f}
            </button>
          );
        })}
      </div>

      <div className="space-y-2">
        {shown.map((a) => {
          const c = colorOf(a.color as AnnoKey);
          return (
            <article key={a.id} className="group border border-line-p/70 bg-paper/[.02] px-4 py-3">
              <div className="flex items-center gap-2 font-sans text-[10.5px] text-paper-mute">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: c.dot }} />
                <Link to={`/book/${a.book}/${a.juan}`} className="text-paper/82 hover:text-paper-hi">
                  {nameOf(a.book)} · {juanLabel(a.juan)}
                </Link>
                <span className="ml-auto">{new Date(a.at).toLocaleDateString('zh-CN')}</span>
                <button
                  onClick={() => removeAnno(a.id)}
                  className="text-paper-mute opacity-0 transition-opacity hover:text-zhu group-hover:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="mt-2 border-l-2 pl-2.5 font-serif text-[12px] leading-relaxed text-paper-dim" style={{ borderColor: c.dot }}>
                {a.text}
              </p>
              {a.note && (
                <p className="mt-1.5 pl-2.5 font-serif text-[13.5px] leading-[1.95] text-paper/85">{a.note}</p>
              )}
            </article>
          );
        })}
        {!shown.length && (
          <p className="py-16 text-center font-kai text-[13px] tracking-[.18em] text-paper-mute">
            还没有批注
          </p>
        )}
      </div>

      {bms.length > 0 && (
        <section className="mt-12">
          <h2 className="border-b border-line-p pb-3 font-kai text-[15px] tracking-[.26em] text-paper/70">书签</h2>
          <ul className="mt-3 divide-y divide-line-p/50">
            {bms.map((b) => (
              <li key={b.id} className="group flex items-baseline gap-3 py-2.5">
                <Link to={`/book/${b.book}/${b.juan}`} className="min-w-0 flex-1">
                  <span className="font-serif text-[13px] text-paper/78">{b.label || b.juanTitle}</span>
                  <span className="ml-2 font-sans text-[10px] text-paper-mute">
                    {nameOf(b.book)} · {b.juanTitle}
                  </span>
                </Link>
                <button
                  onClick={() => removeBm(b.id)}
                  className="text-paper-mute opacity-0 transition-opacity hover:text-zhu group-hover:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}