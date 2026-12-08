/** 一函：函头（序数 / 名 / 提要 / 数目）+ 书墙 */
import { useNavigate } from 'react-router-dom';
import type { Book, Cat } from '@all-history/shared';
import { CAT_META, fmtNum, shelfSort } from '@all-history/shared';
import { Book3D } from './Book3D';

export function CaseSection({ cat, books }: { cat: Cat; books: Book[] }) {
  const nav = useNavigate();
  const meta = CAT_META[cat];
  const sorted = [...books].sort(shelfSort);
  const juanSum = sorted.reduce((s, b) => s + (b.juan || 0), 0);
  const doneSum = sorted.reduce((s, b) => s + (b.done || 0), 0);

  return (
    <section id={`case-${cat}`} className="relative scroll-mt-24 border-t border-line-p pt-8 xl:pl-8">
      {/* 一道书档：只在宽屏做视觉分隔，不重复函名 */}
      <div className="pointer-events-none absolute left-0 top-0 hidden h-full w-px bg-gradient-to-b from-paper/18 via-paper/6 to-transparent xl:block" />

      <div className="mb-6 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="font-sans text-[10px] tracking-[.2em] text-zhu/85">第{meta.idx}函</span>
        <h2 className="font-kai text-[19px] tracking-[.3em] text-paper-hi">{cat}</h2>
        <span className="font-sans text-[10.5px] text-paper/30">
          {sorted.length} 部 · {fmtNum(juanSum)} 卷
          {doneSum > 0 && ` · 已录 ${fmtNum(doneSum)} 卷`}
        </span>
        <span className="ml-auto hidden font-serif text-[11.5px] tracking-wide text-paper/28 sm:block">
          {meta.desc}
        </span>
      </div>

      <div className="flex flex-wrap gap-x-5 gap-y-7 sm:gap-x-6">
        {sorted.map((b) => (
          <Book3D key={b.slug} book={b} onClick={() => nav(`/book/${b.slug}`)} showDone />
        ))}
      </div>
    </section>
  );
}