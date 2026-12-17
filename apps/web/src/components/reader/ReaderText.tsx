/** 正文渲染：竖排走 writing-mode 横滚，横排走常规流；批注以 mark 叠加
 *  材质与版式：纸面颗粒（REQ-030）、界行（REQ-031）、聚焦模式（REQ-036） */
import { memo, useCallback, useEffect, useState, type CSSProperties, type RefObject } from 'react';
import type { Annotation } from '@/stores/prefs';
import { slicePara } from '@/lib/annotate';
import { GRAIN, LEAF_RULE, PAPER_TONES, READER, type PaperKey } from '@/lib/constants';
import { vFontSize } from '@/lib/typography';
import { cn } from '@/lib/utils';

interface Props {
  paras: string[];
  layout: 'v' | 'h';
  colSize: number;
  lineHeight: number;
  paper: PaperKey;
  anns: Annotation[];
  bodyRef: RefObject<HTMLDivElement | null>;
  /** 正文字体族（REQ-059）；不传则沿用全局 serif 栈 */
  fontFamily?: string;
  /** 窄屏：收紧留白并限制竖排字号，不改用户偏好 */
  compact?: boolean;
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
  fontFamily,
  compact = false,
  onPicked,
  className
}: Props) {
  const tone = PAPER_TONES[paper];
  const vertical = layout === 'v';
  const fontSize = vertical
    ? vFontSize(colSize, compact)
    : Math.round((compact ? Math.min(colSize, 30) : colSize) * 0.62);

  /** 竖排列宽由字号 × 行高决定，界行的周期必须跟着它走，否则改字号就错列 */
  const colPx = Math.round(fontSize * lineHeight);

  /** 聚焦模式：双击一段，其余退后；Esc 或再次双击退出 */
  const [focus, setFocus] = useState<number | null>(null);

  const toggleFocus = useCallback((i: number) => {
    setFocus((cur) => (cur === i ? null : i));
  }, []);

  useEffect(() => {
    if (focus === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA)$/.test(t.tagName)) return;
      setFocus(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focus]);

  const grainStyle = {
    '--grain-op': GRAIN.ink[paper],
    '--grain-blend': paper === 'cool' ? GRAIN.coolBlend : 'multiply'
  } as CSSProperties;

  const leafStyle = {
    '--leaf-col': `${colPx}px`,
    '--leaf-rule': LEAF_RULE[paper]
  } as CSSProperties;

  const padStyle: CSSProperties = vertical
    ? {
        // 竖排的左右页边由纸页容器给（PAGE.gutter），正文自己不留边，
        // 否则每页宽度不是列宽的整数倍，翻页会切出半截字
        paddingRight: 0,
        paddingLeft: 0
      }
    : {};

  return (
    <div
      ref={bodyRef}
      className={cn(
        'paper-grain text-ink',
        vertical ? 'vertical h-full py-6 sm:py-8' : 'mx-auto max-w-[46em] px-5 py-8 sm:px-10 sm:py-10',
        className
      )}
      style={{ fontSize, lineHeight, color: tone.ink, columnFill: 'auto', fontFamily, ...grainStyle, ...padStyle }}
    >
      <div
        className={cn(vertical && 'leaf-lines h-full', focus !== null && 'focus-on')}
        style={leafStyle}
      >
        {paras.map((p, i) => {
          const segs = slicePara(p, anns, i);
          return (
            <p
              key={i}
              data-para={i}
              onClick={() => onPicked?.(i)}
              onDoubleClick={() => toggleFocus(i)}
              className={cn(
                'cursor-text',
                vertical ? 'mb-0 mr-0' : 'mb-[0.85em] indent-[2em]',
                // 竖排时段落之间的呼吸：靠右侧内边距
                vertical && '[padding-right:1.1em]',
                focus === i && 'is-focus'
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
    </div>
  );
});