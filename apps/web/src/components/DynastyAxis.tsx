/** 朝代轴：严格按时序排列，点选即筛书目；选中标记会沿轴滑动 */
import { motion } from 'framer-motion';
import type { Book } from '@all-history/shared';
import { DYNAXIS, spanOf } from '@all-history/shared';
import { springSoft } from '@/lib/motion';
import { cn } from '@/lib/utils';

interface Props {
  books: Book[];
  active: string | null;
  onPick: (dyn: string | null) => void;
}

export function DynastyAxis({ books, active, onPick }: Props) {
  const counts = new Map<string, number>();
  for (const b of books) {
    const s = spanOf(b.dyn);
    if (!s) continue;
    for (const [label, a, z] of DYNAXIS) {
      if (s[0] <= z && s[1] >= a) counts.set(label, (counts.get(label) ?? 0) + 1);
    }
  }

  return (
    <div className="relative">
      <div className="flex items-center justify-between pb-2">
        <span className="font-kai text-[11px] tracking-[.3em] text-paper-dim">朝代轴 · 自上右行</span>
        <button
          onClick={() => onPick(null)}
          className={cn(
            'font-sans text-[11px] tracking-[.14em] transition-colors',
            active ? 'text-paper-mute hover:text-paper-hi' : 'text-zhu-lit'
          )}
        >
          全部
        </button>
      </div>

      <div className="no-scrollbar -mx-1 overflow-x-auto pb-1">
        <div className="flex min-w-max items-end gap-0 px-1">
          {DYNAXIS.map(([label], i) => {
            const n = counts.get(label) ?? 0;
            const on = active === label;
            return (
              <motion.button
                key={label}
                onClick={() => onPick(on ? null : label)}
                disabled={!n}
                whileTap={n ? { scale: 0.94 } : undefined}
                transition={springSoft}
                className={cn(
                  'group relative flex w-[54px] shrink-0 flex-col items-center pb-2 pt-6',
                  'border-t border-r border-line-p',
                  i === 0 && 'border-l',
                  !n && 'cursor-default opacity-45'
                )}
              >
                {/* 选中标记：沿轴滑动 */}
                {on && (
                  <motion.span
                    layoutId="axis-mark"
                    className="absolute inset-0 bg-paper/[.09] ring-1 ring-inset ring-zhu-lit/45"
                    transition={springSoft}
                  />
                )}

                <span
                  className={cn(
                    'absolute top-0 h-2 w-px -translate-y-full transition-colors',
                    on ? 'bg-zhu-lit' : 'bg-paper/35'
                  )}
                />
                <span
                  className={cn(
                    'relative font-kai text-[12px] tracking-[.08em] transition-colors',
                    on ? 'text-zhu-lit' : 'text-paper/88 group-hover:text-paper-hi'
                  )}
                >
                  {label}
                </span>
                <span
                  className={cn(
                    'relative mt-0.5 font-sans text-[9px] tabular-nums transition-colors',
                    on ? 'text-zhu-lit/90' : 'text-paper-mute'
                  )}
                >
                  {n || '·'}
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}