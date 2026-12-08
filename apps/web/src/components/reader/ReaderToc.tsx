/** 卷目抽屉：连续卷次、当前卷高亮、卷名过滤；不再需要退回总目录 */
import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { juanLabel, shortTitle, type BookDetail } from '@all-history/shared';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

interface Props {
  book: BookDetail;
  cur: number;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onGo: (no: number) => void;
}

export function ReaderToc({ book, cur, open, onOpenChange, onGo }: Props) {
  const [q, setQ] = useState('');
  const list = book.juanList ?? [];

  const shown = useMemo(() => {
    const k = q.trim();
    if (!k) return list;
    return list.filter((j) => j.title.includes(k) || String(j.no).includes(k));
  }, [list, q]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={`${book.name} · 目次 ${list.length} 卷`} side="right">
        <div className="flex items-center gap-2 border-b border-ink/10 px-5 py-2">
          <Search className="h-3.5 w-3.5 text-ink/62" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="过滤卷名"
            className="h-8 flex-1 bg-transparent font-serif text-[13px] text-ink outline-none placeholder:text-ink/62"
          />
        </div>

        <div className="h-[calc(100%_-_96px)] overflow-y-auto px-2 py-2">
          {shown.map((j) => {
            const on = j.no === cur;
            const t = shortTitle(j.title, book.name);
            return (
              <button
                key={j.no}
                onClick={() => {
                  onGo(j.no);
                  onOpenChange(false);
                }}
                className={cn(
                  'flex w-full items-baseline gap-3 px-3 py-[7px] text-left transition-colors',
                  on ? 'bg-zhu/[.09]' : 'hover:bg-ink/[.05]'
                )}
              >
                <span
                  className={cn(
                    'w-12 shrink-0 font-sans text-[10.5px] tabular-nums',
                    on ? 'text-zhu' : 'text-ink/62'
                  )}
                >
                  {juanLabel(j.no)}
                </span>
                <span
                  className={cn(
                    'min-w-0 flex-1 truncate font-serif text-[13px]',
                    on ? 'text-ink' : 'text-ink/85'
                  )}
                >
                  {t || '（原卷无题）'}
                </span>
                {j.has ? (
                  <span className="shrink-0 text-[9px] text-zhu/60">已录</span>
                ) : (
                  <span className="shrink-0 text-[9px] text-ink/62">待取</span>
                )}
              </button>
            );
          })}
          {!shown.length && (
            <p className="py-10 text-center font-serif text-[12px] text-ink/62">没有匹配的卷</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}