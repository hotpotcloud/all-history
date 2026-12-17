/** 卷末：直接接下一卷，不必退回总目录 */
import { ArrowLeft, ArrowRight, List } from 'lucide-react';
import { juanLabel, shortTitle, type CatalogEntry } from '@all-history/shared';

interface Props {
  prev?: CatalogEntry;
  next?: CatalogEntry;
  bookName: string;
  onGo: (no: number) => void;
  onToc: () => void;
  /** 紧凑阅读（REQ-063）：压成一条，只留卷名 */
  dense?: boolean;
}

export function ReaderNav({ prev, next, bookName, onGo, onToc, dense = false }: Props) {
  const padY = dense ? 'py-1' : 'py-2.5 sm:py-3';
  const capCls = dense ? 'hidden' : 'block font-sans text-[9.5px] tracking-[.16em] text-ink3';
  const nameCls = dense
    ? 'block truncate font-serif text-[11.5px] text-ink/85'
    : 'mt-0.5 block truncate font-serif text-[12.5px] text-ink/85';

  return (
    <div
      className={
        dense
          ? 'border-t border-ink/12 bg-paper-lo/40 px-2 py-1 pb-[calc(0.25rem_+_env(safe-area-inset-bottom))]'
          : 'border-t border-ink/12 bg-paper-lo/40 px-3 py-2.5 pb-[calc(0.625rem_+_env(safe-area-inset-bottom))] sm:px-8 sm:py-5'
      }
    >
      <div className="flex items-stretch gap-2">
        <button
          disabled={!prev}
          onClick={() => prev && onGo(prev.no)}
          className={`group flex min-w-0 flex-1 items-center gap-2 border border-ink/15 px-3 ${padY} text-left transition-colors enabled:hover:border-ink/35 enabled:hover:bg-ink/[.04] disabled:opacity-70`}
        >
          <ArrowLeft className="h-4 w-4 shrink-0 text-ink3" />
          <span className="min-w-0">
            <span className={capCls}>上一卷</span>
            <span className={nameCls}>
              {prev ? shortTitle(prev.title, bookName) || juanLabel(prev.no) : '已是首卷'}
            </span>
          </span>
        </button>

        <button
          onClick={onToc}
          className="grid w-12 shrink-0 place-items-center border border-ink/15 text-ink3 transition-colors hover:border-ink/35 hover:text-ink"
          title="目次"
        >
          <List className="h-4 w-4" />
        </button>

        <button
          disabled={!next}
          onClick={() => next && onGo(next.no)}
          className={`group flex min-w-0 flex-1 items-center justify-end gap-2 border border-ink/15 px-3 ${padY} text-right transition-colors enabled:hover:border-ink/35 enabled:hover:bg-ink/[.04] disabled:opacity-70`}
        >
          <span className="min-w-0">
            <span className={capCls}>下一卷</span>
            <span className={nameCls}>
              {next ? shortTitle(next.title, bookName) || juanLabel(next.no) : '已是末卷'}
            </span>
          </span>
          <ArrowRight className="h-4 w-4 shrink-0 text-ink3" />
        </button>
      </div>
    </div>
  );
}