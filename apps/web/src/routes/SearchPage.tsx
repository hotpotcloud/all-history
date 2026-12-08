/** 检索：全书库原文全文，命中处高亮，跳卷并定位到段 */
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search as SearchIcon } from 'lucide-react';
import { api } from '@/lib/api';
import { SEARCH } from '@/lib/constants';

const SUGGEST = ['王安石', '赤壁', '贞观', '长平', '司马迁', '玄武门'];

function Mark({ text, q }: { text: string; q: string }) {
  const parts = text.split(q);
  return (
    <>
      {parts.map((p, i) => (
        <span key={i}>
          {p}
          {i < parts.length - 1 && <em className="not-italic bg-zhu/22 text-zhu">{q}</em>}
        </span>
      ))}
    </>
  );
}

export default function SearchPage() {
  const [sp] = useSearchParams();
  const q = sp.get('q') ?? '';
  const [input, setInput] = useState(q);
  const nav = useNavigate();

  useEffect(() => setInput(q), [q]);

  const { data, isFetching } = useQuery({
    queryKey: ['search', q],
    queryFn: () => api.search(q, SEARCH.limit),
    enabled: q.trim().length >= SEARCH.minLen
  });

  const hits = data?.hits ?? [];

  return (
    <div className="mx-auto max-w-[880px] px-5 py-12">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (input.trim()) nav(`/search?q=${encodeURIComponent(input.trim())}`);
        }}
        className="flex items-center gap-3 border-b border-line-p pb-3"
      >
        <SearchIcon className="h-4 w-4 shrink-0 text-paper-mute" />
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          autoFocus
          placeholder="人名、地名、年号，或一句原文"
          className="h-10 flex-1 bg-transparent font-serif text-[17px] text-paper-hi outline-none placeholder:text-paper-mute"
        />
        <button type="submit" className="font-sans text-[11px] tracking-[.16em] text-paper-dim hover:text-paper">
          检索
        </button>
      </form>

      <div className="mt-4 flex items-baseline gap-3 font-sans text-[10.5px] text-paper-mute">
        {q && <span>「{q}」</span>}
        {data && <span>{hits.length} 条 · {data.took} ms</span>}
        {isFetching && <span>检索中…</span>}
      </div>

      {!q && (
        <div className="mt-8">
          <p className="font-sans text-[10px] tracking-[.24em] text-paper-mute">试试这些</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {SUGGEST.map((s) => (
              <button
                key={s}
                onClick={() => {
                  setInput(s);
                  nav(`/search?q=${encodeURIComponent(s)}`);
                }}
                className="border border-line-p px-3 py-1.5 font-serif text-[12.5px] text-paper/75 transition-colors hover:border-paper/40 hover:text-paper-hi"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-6 divide-y divide-line-p/60">
        {hits.map((h, i) => (
          <Link
            key={`${h.book}-${h.juan}-${h.para}-${i}`}
            to={`/book/${h.book}/${h.juan}`}
            className="group block py-4 transition-colors hover:bg-paper/[.03]"
          >
            <div className="flex items-baseline gap-2 font-sans text-[10.5px] tracking-[.1em] text-paper-mute">
              <span className="text-paper/82">{h.bookname}</span>
              <span>·</span>
              <span>{h.title}</span>
            </div>
            <p className="mt-1.5 font-serif text-[13.5px] leading-[1.95] text-paper/72 group-hover:text-paper/92">
              <Mark text={h.snippet} q={q} />
            </p>
          </Link>
        ))}
      </div>

      {q && !isFetching && !hits.length && (
        <p className="py-20 text-center font-kai text-[13px] tracking-[.18em] text-paper-mute">没有找到，换个说法试试</p>
      )}
    </div>
  );
}