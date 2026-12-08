/** 正文渲染：竖排走 writing-mode 横滚，横排走常规流；批注以 mark 叠加 */
import { memo, type RefObject } from 'react';
import type { Annotation } from '@/stores/prefs';
import { slicePara } from '@/lib/annotate';
import { PAPER_TONES, type PaperKey } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface Props {
  paras: string[];
  layout: 'v' | 'h';
  colSize: number;
  lineHeight: number;
  paper: PaperKey;
  anns: Annotation[];
  bodyRef: RefObject<HTMLDivElement | null>;
  onPicked?: (block: number) => void;
  className?: string;
}

export const ReaderText = memo(function ReaderText({
  paras,
  layout,
  colSize,
  lineHeight,
  paper,
  anns,
  bodyRef,
  onPicked,
  className
}: Props) {
  const tone = PAPER_TONES[paper];
  const vertical = layout === 'v';

  return (
    <div
      ref={bodyRef}
      className={cn(
        'text-ink',
        vertical
          ? 'vertical h-full px-10 py-8 [column-gap:0]'
          : 'mx-auto max-w-[46em] px-6 py-10 sm:px-10',
        className
      )}
      style={{
        fontSize: vertical ? colSize : Math.round(colSize * 0.62),
        lineHeight,
        color: tone.ink,
        columnFill: 'auto'
      }}
    >
      {paras.map((p, i) => {
        const segs = slicePara(p, anns, i);
        return (
          <p
            key={i}
            data-para={i}
            onClick={() => onPicked?.(i)}
            className={cn(
              'cursor-text',
              vertical ? 'mb-0 mr-0 pr-[2em]' : 'mb-[0.85em] indent-[2em]',
              // 竖排时段落之间的呼吸：靠右侧内边距
              vertical && '[padding-right:1.1em]'
            )}
          >
            {segs.map((s, k) =>
              s.anno ? (
                <mark
                  key={k}
                  title={s.anno.note || s.anno.text}
                  style={{ background: s.bg, color: 'inherit', boxShadow: `inset 0 -2px 0 ${s.color}` }}
                  className="cursor-help"
                >
                  {s.text}
                </mark>
              ) : (
                <span key={k}>{s.text}</span>
              )
            )}
          </p>
        );
      })}
    </div>
  );
});