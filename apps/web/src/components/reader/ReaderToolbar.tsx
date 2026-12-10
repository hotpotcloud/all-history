/** 阅读器工具栏：版式、字号、纸色、目录、书签、批注 */
import { Link } from 'react-router-dom';
import { ArrowLeft, Bookmark, Columns2, List, Minus, Palette, PenLine, Plus, Rows2 } from 'lucide-react';
import { PAPER_TONES, READER, type PaperKey } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface Props {
  slug: string;
  bookName: string;
  juanTitle: string;
  chars: number;
  /** 本卷序号与全书卷数：卷 7 / 130（REQ-038） */
  juanNo: number;
  juanTotal: number;
  layout: 'v' | 'h';
  colSize: number;
  paper: PaperKey;
  noteCount: number;
  bookmarked: boolean;
  onToggleLayout: () => void;
  onColSize: (n: number) => void;
  onPaper: (p: PaperKey) => void;
  onToc: () => void;
  onBookmark: () => void;
  onNote: () => void;
}

export function ReaderToolbar(p: Props) {
  return (
    <div className="sticky top-0 z-20 flex h-[56px] items-center gap-2 border-b border-ink/12 bg-paper-hi/95 px-3 backdrop-blur-md sm:px-5">
      <Link
        to={`/book/${p.slug}`}
        className="group flex min-w-0 items-center gap-2 text-ink/85 transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" />
        <span className="truncate font-kai text-[13.5px] tracking-[.14em]">{p.bookName}</span>
      </Link>

      <span className="hidden shrink-0 font-serif text-[12px] text-ink/62 sm:inline">·</span>
      <span className="hidden truncate font-serif text-[12.5px] text-ink/85 sm:inline">
        {p.juanTitle}
      </span>

      <div className="ml-auto flex shrink-0 items-center gap-1">
        {/* 字号 */}
        <div className="hidden items-center gap-0.5 sm:flex">
          <button
            onClick={() => p.onColSize(Math.max(READER.colMin, p.colSize - 2))}
            className="grid h-8 w-7 place-items-center text-ink/62 transition-colors hover:text-ink"
            title="缩小字号"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="w-6 text-center font-sans text-[10px] tabular-nums text-ink/62">{p.colSize}</span>
          <button
            onClick={() => p.onColSize(Math.min(READER.colMax, p.colSize + 2))}
            className="grid h-8 w-7 place-items-center text-ink/62 transition-colors hover:text-ink"
            title="放大字号"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* 纸色 */}
        <div className="hidden items-center gap-1 pl-2 lg:flex">
          <Palette className="mr-0.5 h-3.5 w-3.5 text-ink/62" />
          {(Object.keys(PAPER_TONES) as PaperKey[]).map((k) => (
            <button
              key={k}
              onClick={() => p.onPaper(k)}
              title={PAPER_TONES[k].name}
              className={cn(
                'h-4 w-4 rounded-full ring-1 ring-ink/25 transition-transform hover:scale-110',
                p.paper === k && 'ring-2 ring-zhu'
              )}
              style={{ background: PAPER_TONES[k].bg }}
            />
          ))}
        </div>

        <span className="mx-1.5 hidden h-4 w-px bg-ink/15 sm:block" />

        <button
          onClick={p.onToggleLayout}
          className="flex h-8 items-center gap-1.5 px-2 text-ink/85 transition-colors hover:bg-ink/[.06] hover:text-ink"
          title={p.layout === 'v' ? '切成横排' : '切成竖排'}
        >
          {p.layout === 'v' ? <Rows2 className="h-4 w-4" /> : <Columns2 className="h-4 w-4" />}
          <span className="hidden font-sans text-[10.5px] tracking-[.1em] sm:inline">{p.layout === 'v' ? '竖' : '横'}</span>
        </button>

        <button
          onClick={p.onToc}
          className="flex h-8 items-center gap-1.5 px-2 text-ink/85 transition-colors hover:bg-ink/[.06] hover:text-ink"
          title="目录"
        >
          <List className="h-4 w-4" />
          <span className="hidden font-sans text-[10.5px] tracking-[.1em] sm:inline">目录</span>
        </button>

        <button
          onClick={p.onBookmark}
          className={cn(
            'flex h-8 items-center gap-1.5 px-2 transition-colors hover:bg-ink/[.06]',
            p.bookmarked ? 'text-zhu' : 'text-ink/85 hover:text-ink'
          )}
          title="在此处夹书签"
        >
          <Bookmark className={cn('h-4 w-4', p.bookmarked && 'fill-zhu/25')} />
          <span className="hidden font-sans text-[10.5px] tracking-[.1em] sm:inline">书签</span>
        </button>

        <button
          onClick={p.onNote}
          className="flex h-8 items-center gap-1.5 px-2 text-ink/85 transition-colors hover:bg-ink/[.06] hover:text-ink"
          title="批注（选中正文后点此）"
        >
          <PenLine className="h-4 w-4" />
          {p.noteCount > 0 && (
            <span className="font-sans text-[10px] tabular-nums text-zhu">{p.noteCount}</span>
          )}
        </button>

        <span className="ml-1 hidden font-sans text-[10px] tabular-nums tracking-[.04em] text-ink/55 sm:inline">
          卷 {p.juanNo} / {p.juanTotal}
        </span>

        <span className="ml-2 hidden font-sans text-[10px] tabular-nums text-ink/55 lg:inline">
          {p.chars.toLocaleString('zh-CN')} 字
        </span>
      </div>
    </div>
  );
}