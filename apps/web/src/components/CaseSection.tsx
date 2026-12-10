/** 一函：函头（序数 / 名 / 提要 / 数目）+ 书墙 */
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import type { Book, Cat } from '@all-history/shared';
import { CAT_META, fmtNum, shelfSort } from '@all-history/shared';
import { Book3D } from './Book3D';
import { EASE } from '@/lib/motion';
import { BOOK } from '@/lib/constants';
import { MOBILE_QUERY, useMediaQuery } from '@/hooks/useMediaQuery';

export function CaseSection({
  cat,
  books,
  lastBook
}: {
  cat: Cat;
  books: Book[];
  /** 在读那本的 slug：书封下垂书签带 */
  lastBook?: string;
}) {
  const nav = useNavigate();
  const meta = CAT_META[cat];
  const mobile = useMediaQuery(MOBILE_QUERY);
  const sorted = [...books].sort(shelfSort);
  const juanSum = sorted.reduce((s, b) => s + (b.juan || 0), 0);
  const doneSum = sorted.reduce((s, b) => s + (b.done || 0), 0);

  return (
    <motion.section
      id={`case-${cat}`}
      className="relative scroll-mt-24 border-t border-line-p pt-8 xl:pl-8"
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.4, ease: EASE }}
    >
      {/* 一道书档：只在宽屏做视觉分隔，不重复函名 */}
      <div className="pointer-events-none absolute left-0 top-0 hidden h-full w-px bg-gradient-to-b from-paper/20 via-paper/8 to-transparent xl:block" />

      <div className="mb-6 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="font-sans text-[10px] tracking-[.2em] text-zhu-lit">第{meta.idx}函</span>
        <h2 className="font-kai text-[19px] tracking-[.3em] text-paper-hi">{cat}</h2>
        <span className="font-sans text-[10.5px] text-paper-mute">
          {sorted.length} 部 · {fmtNum(juanSum)} 卷
          {doneSum > 0 && ` · 已录 ${fmtNum(doneSum)} 卷`}
        </span>
        <span className="ml-auto hidden font-serif text-[11.5px] tracking-wide text-paper-dim sm:block">
          {meta.desc}
        </span>
      </div>

      <div className="flex flex-wrap justify-center gap-x-2.5 gap-y-6 sm:justify-start sm:gap-x-6 sm:gap-y-10">
        {sorted.map((b, i) => (
          <Book3D
            key={b.slug}
            book={b}
            index={i}
            w={mobile ? BOOK.mobileW : undefined}
            h={mobile ? BOOK.mobileH : undefined}
            onClick={() => nav(`/book/${b.slug}`)}
            showDone
            ribbon={b.slug === lastBook}
          />
        ))}
      </div>
    </motion.section>
  );
}