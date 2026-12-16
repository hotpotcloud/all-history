/** 卷目：按卷序平铺，已录/待取两态，点即开卷 */
import { useMemo, useState } from 'react';
import { juanLabel, shortTitle, type CatalogEntry } from '@all-history/shared';
import { cn } from '@/lib/utils';

interface Props {
  list: CatalogEntry[];
  bookName: string;
  cur?: number;
  onGo: (no: number) => void;
}

const PAGE = 120;

export function JuanGrid({ list, bookName, cur, onGo }: Props) {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);

  const shown = useMemo(() => {
    const k = q.trim();
    if (!k) return list;
    return list.filter((j) => j.title.includes(k) || String(j.no) === k);
  }, [list, q]);

  const pages = Math.max(1, Math.ceil(shown.length / PAGE));
  const slice = shown.slice(page * PAGE, page * PAGE + PAGE);

  if (!list.length) {
    return (
      <section className="pb-16">
        <h2 className="font-kai text-[16px] tracking-[.26em] text-paper-hi">卷目</h2>
        <p className="mt-3 max-w-[560px] font-serif text-[12.5px] leading-[1.9] text-paper-mute">
          这部书只登记了书目，源站上没找到可取的卷目，因此没有正文。若你知道可用的公开源，按
          <code className="mx-1 text-paper/80">docs/catalog.md</code>
          的流程补一部即可。
        </p>
      </section>
    );
  }

  return (
    <section className="pb-16">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 className="font-kai text-[16px] tracking-[.26em] text-paper-hi">卷目</h2>
        <span className="font-sans text-[10.5px] text-paper-mute">
          共 {list.length} 卷
          {list.some((j) => !j.has) && ` · 待取 ${list.filter((j) => !j.has).length} 卷`}
        </span>
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(0);
          }}
          placeholder="过滤卷题"
          className="ml-auto h-8 w-40 bg-transparent px-1 font-serif text-[12.5px] text-paper-hi outline-none placeholder:text-paper-mute border-b border-line-p focus:border-zhu/60"
        />
      </div>

      <div className="grid grid-cols-2 gap-x-6 gap-y-[1px] sm:grid-cols-3 lg:grid-cols-4">
        {slice.map((j) => (
          <button
            key={j.no}
            onClick={() => onGo(j.no)}
            className={cn(
              'group flex items-baseline gap-2 border-b border-line-p/60 py-2 text-left transition-colors',
              'hover:border-paper/30',
              cur === j.no && 'border-zhu/60'
            )}
          >
            <span
              className={cn(
                'w-11 shrink-0 font-sans text-[10px] tabular-nums',
                cur === j.no ? 'text-zhu' : 'text-paper-mute'
              )}
            >
              {juanLabel(j.no)}
            </span>
            <span className="min-w-0 flex-1 truncate font-serif text-[12.5px] text-paper/72 group-hover:text-paper-hi">
              {shortTitle(j.title, bookName) || '—'}
            </span>
            {!j.has && <span className="shrink-0 text-[9px] text-paper-mute">待取</span>}
          </button>
        ))}
      </div>

      {pages > 1 && (
        <div className="mt-5 flex items-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            className="border border-line-p px-2.5 py-1 font-sans text-[10.5px] text-paper/72 disabled:opacity-25"
          >
            前
          </button>
          <span className="font-sans text-[10px] tabular-nums text-paper-mute">
            {page + 1} / {pages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(pages - 1, p + 1))}
            disabled={page >= pages - 1}
            className="border border-line-p px-2.5 py-1 font-sans text-[10.5px] text-paper/72 disabled:opacity-25"
          >
            后
          </button>
        </div>
      )}
    </section>
  );
}