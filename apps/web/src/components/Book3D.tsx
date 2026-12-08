/** 立体书：封面 + 书脊 + 书口三层，悬停抬升；书名题签按字数分档缩排 */
import { memo } from 'react';
import type { Book } from '@all-history/shared';
import { fmtNum } from '@all-history/shared';
import { cn } from '@/lib/utils';

export function thick(juan: number): number {
  const n = Math.max(1, juan || 1);
  return Math.min(38, Math.max(14, 14 + (22 * Math.log(n + 1)) / Math.log(521)));
}

const clean = (s: string) => s.replace(/[《》（）()]/g, '');

/** 题签竖排：字越多字越小 */
function labelSize(name: string): number {
  const n = clean(name).length;
  if (n <= 5) return 17;
  if (n <= 7) return 15.5;
  if (n <= 9) return 13.5;
  return 12;
}

interface Props {
  book: Book;
  w?: number;
  h?: number;
  onClick?: () => void;
  className?: string;
  /** 是否显示已入库字数角标 */
  showDone?: boolean;
}

export const Book3D = memo(function Book3D({ book, w = 126, h = 180, onClick, className, showDone }: Props) {
  const d = thick(book.juan);
  const name = clean(book.name);
  const fs = labelSize(book.name);
  const ratio = book.juan ? Math.min(1, (book.done ?? 0) / book.juan) : 0;

  return (
    <button
      type="button"
      onClick={onClick}
      title={`${book.name} · ${book.author || '佚名'} · ${book.dyn}`}
      className={cn(
        'group relative block shrink-0 text-left outline-none transition-transform duration-300',
        'hover:-translate-y-1.5 focus-visible:-translate-y-1.5',
        className
      )}
      style={{ width: w + d + 6, height: h + 8, perspective: '1400px' }}
    >
      <div
        className="relative h-full w-full transition-transform duration-500 ease-out will-change-transform"
        style={{
          width: w,
          height: h,
          transformStyle: 'preserve-3d',
          transform: 'rotateY(22deg) rotateX(4deg)'
        }}
      >
        {/* 书脊（左） */}
        <div
          className="absolute left-0 top-0 origin-left"
          style={{
            width: d,
            height: h,
            transform: 'rotateY(-90deg)',
            background: 'linear-gradient(90deg,#c9bda4 0%,#ddd2ba 55%,#b9ac93 100%)',
            boxShadow: 'inset -1px 0 0 rgba(23,22,20,.28), inset 1px 0 0 rgba(255,255,255,.35)'
          }}
        >
          <div className="spine-text absolute inset-x-0 top-2 flex justify-center font-kai text-[8px] leading-[1.25] text-ink/55">
            {name.slice(0, 18)}
          </div>
        </div>

        {/* 封面 */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{
            transform: `translateZ(${d / 2}px)`,
            background: 'linear-gradient(155deg,#EFE7D6 0%,#E4DAC4 62%,#D6C9AE 100%)',
            boxShadow:
              'inset 0 0 0 1px rgba(23,22,20,.18), inset 0 0 34px rgba(139,112,64,.14), 0 20px 30px -22px rgba(0,0,0,.85)'
          }}
        >
          {/* 包角 */}
          <div className="absolute left-0 top-0 h-5 w-5 border-b border-r border-ink/20 bg-ink/[.05]" />
          <div className="absolute bottom-0 right-0 h-5 w-5 border-l border-t border-ink/20 bg-ink/[.05]" />

          {/* 题签 */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className="flex items-center justify-center border border-ink/25 bg-paper-hi/[.72] px-1.5 py-2"
              style={{ height: h * 0.62, boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.5)' }}
            >
              <span
                className="spine-text font-kai text-ink/85"
                style={{ fontSize: fs, letterSpacing: '0.14em', lineHeight: 1.28 }}
              >
                {name}
              </span>
            </div>
          </div>

          {/* 卷数 */}
          <div className="absolute bottom-1.5 left-1.5 font-sans text-[9px] tracking-wide text-ink/45">
            {book.juan ? `${book.juan} 卷` : '存目'}
          </div>

          {/* 读进度红点 */}
          {ratio > 0 && (
            <div className="absolute right-1.5 top-1.5 flex flex-col items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-zhu" />
              {ratio >= 1 && <span className="font-sans text-[8px] leading-none text-zhu/80">全</span>}
            </div>
          )}

          {/* 纸纹 */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[.16] mix-blend-multiply"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(120,96,52,.5) 0 1px, transparent 1px 4px)'
            }}
          />
        </div>

        {/* 书口（右，露出的纸页断面） */}
        <div
          className="absolute top-0 origin-right"
          style={{
            right: 0,
            width: Math.max(4, d * 0.62),
            height: h,
            transform: 'rotateY(90deg)',
            background:
              'repeating-linear-gradient(180deg,#efe7d5 0 1.5px,#d8cbb0 1.5px 2.5px,#f3ecdc 2.5px 4px)',
            boxShadow: 'inset 0 0 0 1px rgba(23,22,20,.16)'
          }}
        />
      </div>

      {/* 书名 / 著者：悬停浮出，补足封面放不下的信息 */}
      <div className="pointer-events-none absolute -bottom-1 left-0 w-full translate-y-1 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:opacity-100">
        <div className="bg-indigo-deep/92 px-1.5 py-1 ring-1 ring-line-p">
          <div className="truncate font-kai text-[11px] leading-tight text-paper-hi">{book.name}</div>
          <div className="truncate font-sans text-[9px] leading-tight text-paper/45">
            {book.author || '佚名'}
            {showDone && book.done ? ` · ${fmtNum(book.chars)} 字` : ''}
          </div>
        </div>
      </div>
    </button>
  );
});