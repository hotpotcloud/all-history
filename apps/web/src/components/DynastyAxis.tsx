/** 朝代轴：严格按时序排列，点选即筛书目；节点下标注该代藏书数 */
import type { Book } from '@all-history/shared';
import { DYNAXIS, spanOf } from '@all-history/shared';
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
        <span className="font-kai text-[11px] tracking-[.3em] text-paper/40">朝代轴 · 自上右行</span>
        <button
          onClick={() => onPick(null)}
          className={cn(
            'font-sans text-[10.5px] tracking-[.16em] transition-colors',
            active ? 'text-paper/45 hover:text-paper' : 'text-zhu'
          )}
        >
          全部
        </button>
      </div>

      <div className="-mx-1 overflow-x-auto pb-1">
        <div className="flex min-w-max items-end gap-0 px-1">
          {DYNAXIS.map(([label], i) => {
            const n = counts.get(label) ?? 0;
            const on = active === label;
            return (
              <button
                key={label}
                onClick={() => onPick(on ? null : label)}
                disabled={!n}
                className={cn(
                  'group relative flex w-[54px] shrink-0 flex-col items-center pb-2 pt-6 transition-all',
                  'border-t border-line-p',
                  i === 0 && 'border-l border-line-p',
                  'border-r',
                  !n && 'cursor-default opacity-30',
                  on && 'bg-paper/[.05]'
                )}
              >
                {/* 刻度 */}
                <span
                  className={cn(
                    'absolute top-0 h-2 w-px -translate-y-full bg-paper/25 transition-colors',
                    on && 'bg-zhu'
                  )}
                />
                <span
                  className={cn(
                    'font-kai text-[12px] tracking-[.1em] transition-colors',
                    on ? 'text-zhu' : 'text-paper/62 group-hover:text-paper-hi'
                  )}
                >
                  {label}
                </span>
                <span className="mt-0.5 font-sans text-[8.5px] tabular-nums text-paper/28">
                  {n || ''}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}