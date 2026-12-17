/** 阅读器工具栏：版式、字号、纸色、目录、书签、批注 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Bookmark, Columns2, List, Minus, Palette, PenLine, Plus, Rows2, Shrink, Type } from 'lucide-react';
import { DENSE, PAPER_TONES, READER, type FontKey, type PaperKey } from '@/lib/constants';
import { FontPicker } from './FontPicker';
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
  /** 正文字体（REQ-059） */
  font: FontKey;
  noteCount: number;
  bookmarked: boolean;
  /** 紧凑阅读已生效（REQ-063）：收薄工具栏，只留必要控件 */
  dense: boolean;
  onToggleDense: () => void;
  onToggleLayout: () => void;
  onColSize: (n: number) => void;
  onPaper: (p: PaperKey) => void;
  onFont: (f: FontKey) => void;
  onToc: () => void;
  onBookmark: () => void;
  onNote: () => void;
}

export function ReaderToolbar(p: Props) {
  const [fontOpen, setFontOpen] = useState(false);

  return (
    <div
      className={cn(
        'sticky top-0 z-20 flex items-center gap-2 border-b border-ink/12 bg-paper-hi/95 px-3 backdrop-blur-md sm:px-5',
        p.dense ? 'h-[40px] px-2 sm:px-3' : 'h-[56px]'
      )}
      style={{ height: p.dense ? DENSE.barHDense : DENSE.barH }}
    >
      {fontOpen && <FontPicker current={p.font} onPick={p.onFont} onClose={() => setFontOpen(false)} />}
      <Link
        to={`/book/${p.slug}`}
        className="group flex min-w-0 items-center gap-2 text-ink/85 transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" />
        <span className="truncate font-kai text-[13.5px] tracking-[.14em]">{p.bookName}</span>
      </Link>

      <span className="hidden shrink-0 font-serif text-[12px] text-ink2 sm:inline">·</span>
      <span className="hidden truncate font-serif text-[12.5px] text-ink/85 sm:inline">
        {p.juanTitle}
      </span>

      <div className="ml-auto flex shrink-0 items-center gap-1">
        {/* 字号 */}
        <div className="hidden items-center gap-0.5 sm:flex">
          <button
            onClick={() => p.onColSize(Math.max(READER.colMin, p.colSize - 2))}
            className="grid h-8 w-7 place-items-center text-ink2 transition-colors hover:text-ink"
            title="缩小字号"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="w-6 text-center font-sans text-[10px] tabular-nums text-ink2">{p.colSize}</span>
          <button
            onClick={() => p.onColSize(Math.min(READER.colMax, p.colSize + 2))}
            className="grid h-8 w-7 place-items-center text-ink2 transition-colors hover:text-ink"
            title="放大字号"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* 纸色 */}
        <div className="hidden items-center gap-1 pl-2 lg:flex">
          <Palette className="mr-0.5 h-3.5 w-3.5 text-ink2" />
          {(Object.keys(PAPER_TONES) as PaperKey[]).map((k) => (
            <button
              key={k}
              onClick={() => p.onPaper(k)}
              title={PAPER_TONES[k].name}
              className={cn(
                'h-4 w-4 rounded-full ring-1 ring-ink/35 transition-transform hover:scale-110',
                p.paper === k && 'ring-2 ring-zhu'
              )}
              style={{ background: PAPER_TONES[k].bg }}
            />
          ))}
        </div>

        <button
          onClick={() => setFontOpen((v) => !v)}
          className={cn(
            'flex h-8 items-center gap-1.5 px-2 transition-colors hover:bg-ink/[.06]',
            fontOpen ? 'text-zhu' : 'text-ink/85 hover:text-ink'
          )}
          title="正文字体"
        >
          <Type className="h-4 w-4" />
          <span className="hidden font-sans text-[10.5px] tracking-[.1em] sm:inline">字体</span>
        </button>

        <span className="mx-1.5 hidden h-4 w-px bg-line sm:block" />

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

        <span className="ml-1 hidden font-sans text-[10px] tabular-nums tracking-[.04em] text-ink3 sm:inline">
          卷 {p.juanNo} / {p.juanTotal}
        </span>

        <span className="ml-2 hidden font-sans text-[10px] tabular-nums text-ink3 lg:inline">
          {p.chars.toLocaleString('zh-CN')} 字
        </span>

        <button
          onClick={p.onToggleDense}
          className={cn(
            'flex h-8 items-center gap-1.5 px-2 transition-colors hover:bg-ink/[.06]',
            p.dense ? 'text-zhu' : 'text-ink/85 hover:text-ink'
          )}
          title={p.dense ? '恢复常规排版' : '紧凑阅读：窗口缩窄时更省地方'}
        >
          <Shrink className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}