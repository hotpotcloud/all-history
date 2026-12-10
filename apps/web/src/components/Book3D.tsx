/**
 * 立体书：用 2D 分层（书脊 / 书口 / 封面 / 书根）伪造厚度，而不是 preserve-3d。
 * 原因：3D 面片一旦遇到带 transform 或 opacity 动画的祖先就会被压平成平面，
 * 而书架既要进场动画又要悬停抬升。分层做法在任何祖先下都稳定。
 */
import { memo, useState } from 'react';
import { motion } from 'framer-motion';
import type { Book } from '@all-history/shared';
import { fmtNum } from '@all-history/shared';
import { bookTip, bookVariants, springSoft, tapScale } from '@/lib/motion';
import { RIBBON, SHADOW } from '@/lib/constants';
import { cn } from '@/lib/utils';

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** 厚度：14 + 22·ln(n+1)/ln(521) —— 卷多的书真的更厚 */
export function thick(juan: number): number {
  const n = Math.max(1, juan || 1);
  return clamp(14 + (22 * Math.log(n + 1)) / Math.log(521), 14, 36);
}

const clean = (s: string) => s.replace(/[《》（）()]/g, '');

/** 题签竖排：字越多字越小 */
function labelSize(name: string): number {
  const n = clean(name).length;
  if (n <= 4) return 17;
  if (n <= 6) return 15;
  if (n <= 8) return 13;
  return 11.5;
}

interface Props {
  book: Book;
  w?: number;
  h?: number;
  onClick?: () => void;
  className?: string;
  showDone?: boolean;
  /** 在读：书封下缘垂一条朱色书签带（REQ-037） */
  ribbon?: boolean;
  /** 书墙内的序号，用于错峰进场 */
  index?: number;
}

export const Book3D = memo(function Book3D({
  book,
  w = 116,
  h = 176,
  onClick,
  className,
  showDone,
  ribbon = false,
  index = 0
}: Props) {
  const d = thick(book.juan);
  const name = clean(book.name);
  /** 小书按比例缩小题签字号，避免四字书名折行 */
  const fs = labelSize(book.name) * Math.min(1, w / 116);
  const ratio = book.juan ? Math.min(1, (book.done ?? 0) / book.juan) : 0;

  /** 书脊 / 书口的横向厚度：薄到只够示意，不能抢封面的视线 */
  const edge = Math.round(clamp(d * 0.32, 4, 12));
  const spine = Math.round(clamp(d * 0.2, 3, 8));
  const [hover, setHover] = useState(false);

  return (
    <motion.button
      type="button"
      onClick={onClick}
      title={`${book.name} · ${book.author || '佚名'} · ${book.dyn}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.34, ease: [0.2, 0.75, 0.25, 1], delay: Math.min(index, 12) * 0.03 }}
      onHoverStart={() => setHover(true)}
      onHoverEnd={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
      whileTap={tapScale}
      className={cn('group relative block shrink-0 text-left outline-none', className)}
      style={{ width: w + edge + spine, height: h + 16, paddingLeft: spine }}
    >
      <motion.div
        variants={bookVariants}
        animate={hover ? 'hover' : 'rest'}
        transition={springSoft}
        className="relative"
        style={{ width: w, height: h }}
      >
        {/* 书脊：一道布脊，只做暗边与压线，不放字（窄条竖排会糊） */}
        <div
          className="absolute bottom-0 top-0"
          style={{
            left: -spine,
            width: spine + 1,
            background: 'linear-gradient(90deg,#8d8471 0%,#b4a88e 55%,#7d7563 100%)',
            boxShadow: 'inset -1px 0 0 rgba(23,22,20,.45)'
          }}
        />

        {/* 书口：纸页断面，细横纹 + 外侧微暗 */}
        <div
          className="absolute bottom-[1px] top-[1px] overflow-hidden"
          style={{
            left: w,
            width: edge,
            background:
              'repeating-linear-gradient(180deg,#EDE4D0 0 1.5px,#D2C5A6 1.5px 2.6px,#E5DBC4 2.6px 4px)'
          }}
        >
          <div
            className="absolute inset-0"
            style={{
              background: 'linear-gradient(90deg,rgba(255,255,255,.22),rgba(96,80,48,.30))'
            }}
          />
          <div
            className="absolute inset-y-0 right-0 w-px"
            style={{ background: 'rgba(23,22,20,.22)' }}
          />
        </div>

        {/* 书根：底部一道暗边 */}
        <div
          className="absolute left-0"
          style={{
            bottom: -3,
            width: w + 1,
            height: 3,
            background: 'linear-gradient(180deg,#a2957c,#867c67)'
          }}
        />

        {/* 封面 */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{
            background: 'linear-gradient(160deg,#EEE6D6 0%,#E2D8C2 56%,#D0C3A7 100%)',
            boxShadow:
              'inset 0 0 0 1px rgba(60,48,26,.26), inset 0 1px 0 rgba(255,255,255,.5), inset 0 0 40px rgba(120,95,50,.10)'
          }}
        >
          {/* 脊槽：靠书脊一侧的暗过渡，让封面不像贴纸 */}
          <div
            className="absolute inset-y-0 left-0 w-[5px]"
            style={{ background: 'linear-gradient(90deg,rgba(60,48,26,.20),rgba(60,48,26,0))' }}
          />
          {/* 纸面：只留柔光与大块斑驳，不加条纹（细密条纹会变成布纹） */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage: [
                'radial-gradient(125% 85% at 20% 8%, rgba(255,255,255,.5), rgba(255,255,255,0) 58%)',
                'radial-gradient(85% 65% at 85% 95%, rgba(120,96,52,.13), rgba(120,96,52,0) 62%)',
                'radial-gradient(60% 40% at 62% 42%, rgba(255,255,255,.22), rgba(255,255,255,0) 70%)'
              ].join(',')
            }}
          />
          {/* 包角：只留一道折痕，不填色（填色在小尺寸下会变成白标签） */}
          <div
            className="absolute left-0 top-0 h-3 w-3"
            style={{
              borderBottom: '1px solid rgba(60,48,26,.24)',
              borderRight: '1px solid rgba(60,48,26,.24)'
            }}
          />
          <div
            className="absolute bottom-0 right-0 h-3 w-3"
            style={{
              borderTop: '1px solid rgba(60,48,26,.24)',
              borderLeft: '1px solid rgba(60,48,26,.24)'
            }}
          />

          {/* 题签 */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className="flex items-center justify-center"
              style={{
                width: Math.round(w * 0.4),
                height: Math.round(h * 0.52),
                background: 'rgba(244,238,226,.86)',
                border: '1px solid rgba(60,48,26,.34)',
                boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.5), 0 1px 2px rgba(60,48,26,.16)'
              }}
            >
              <span
                className="spine-text font-kai"
                style={{ fontSize: fs, letterSpacing: '0.12em', lineHeight: 1.26, color: 'rgba(23,22,20,.9)' }}
              >
                {name}
              </span>
            </div>
          </div>

          {/* 卷数：暖棕比纯墨更耐看，数字加粗一档，小书也能认清（旧版深灰在缩放截图里糊成一片） */}
          <div
            className="absolute bottom-2.5 left-2.5 flex items-baseline gap-[3px] font-sans"
            style={{ letterSpacing: '0.05em' }}
          >
            {book.juan ? (
              <>
                <b style={{ color: '#54452F', fontSize: 11, fontWeight: 600 }}>{book.juan}</b>
                <span style={{ color: '#7A6851', fontSize: 10 }}>卷</span>
              </>
            ) : (
              <span style={{ color: '#7A6851', fontSize: 10 }}>存目</span>
            )}
          </div>

          {ratio > 0 && (
            <div className="absolute right-2 top-2.5 flex flex-col items-center gap-0.5">
              <span className="h-1.5 w-1.5 rounded-full bg-zhu" />
              {ratio >= 1 && <span className="font-sans text-[7.5px] leading-none text-zhu/85">全</span>}
            </div>
          )}
        </div>

        {/* 书签带：只在在读那一本上垂出来，位置压住书口一侧 */}
        {ribbon && (
          <div
            aria-hidden
            className="pointer-events-none absolute z-[1]"
            style={{
              top: h - 4,
              right: RIBBON.offsetRight,
              width: RIBBON.w,
              height: RIBBON.h,
              background: '#9C2B22',
              clipPath: 'polygon(0 0,100% 0,100% 100%,50% 76%,0 100%)',
              boxShadow: SHADOW.s1,
              opacity: 0.92
            }}
          />
        )}

        {/* 阴影：贴在书下方，随抬升变淡（不参与布局） */}
        <div
          className="pointer-events-none absolute -bottom-1.5 left-2 right-2 h-2 blur-[2px] transition-opacity duration-300"
          style={{
            background: 'radial-gradient(ellipse at center, rgba(0,0,0,.45), rgba(0,0,0,0))',
            opacity: hover ? 0.5 : 0.95
          }}
        />
      </motion.div>

      {/* 题解浮层：书下方，不遮封面 */}
      <motion.div
        variants={bookTip}
        animate={hover ? 'hover' : 'rest'}
        transition={springSoft}
        className="absolute left-0 top-full z-20 mt-1 w-max max-w-[190px]"
      >
        <div className="bg-indigo-deep px-2 py-1.5 shadow-lg shadow-black/45 ring-1 ring-paper/25">
          <div className="truncate font-kai text-[12px] leading-tight text-paper-hi">{book.name}</div>
          <div className="mt-0.5 truncate font-sans text-[10px] leading-tight text-paper-dim">
            {book.author || '佚名'}
          </div>
          {/* 卷数语汇（REQ-038）：凡数字都来自接口，缺值就不出这一行 */}
          {showDone && book.juan ? (
            <div className="mt-0.5 truncate font-sans text-[10px] leading-tight text-paper-mute">
              已录 {fmtNum(book.done ?? 0)} / {fmtNum(book.juan)} 卷
              {book.chars ? ` · ${fmtNum(book.chars)} 字` : ''}
            </div>
          ) : null}
        </div>
      </motion.div>
    </motion.button>
  );
});