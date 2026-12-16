/** 函目标尺：与书脊墙共用 fit 后的宽度与缝隙，点击某段即聚焦该函，再点取消 */
import { motion } from 'framer-motion';
import type { Cat } from '@all-history/shared';
import { CAT_META, fmtNum } from '@all-history/shared';
import { CAT_TINT } from '@/lib/constants';
import { EASE, springSoft } from '@/lib/motion';
import { cn } from '@/lib/utils';

export interface RulerItem {
  cat: Cat;
  count: number;
  /** 该簇在墙上的实际像素宽，用于严格对齐 */
  w: number;
  juan: number;
}

export function CatRuler({
  items,
  active,
  onPick,
  gap,
  onHover
}: {
  items: RulerItem[];
  active: string | null;
  onPick: (c: string | null) => void;
  /** 与墙相同的簇间距，否则刻度会一路错位 */
  gap: number;
  /** 鼠标扫过标尺时，墙上对应的那一函跟着亮起来 */
  onHover?: (c: string | null) => void;
}) {
  return (
    <div className="mt-1.5 flex items-stretch" style={{ gap }}>
      {items.map((it) => {
        const on = active === it.cat;
        const wide = it.w >= 54;
        const narrow = it.w < 22;
        return (
          <motion.button
            key={it.cat}
            type="button"
            onClick={() => onPick(on ? null : it.cat)}
            onMouseEnter={() => onHover?.(it.cat)}
            onMouseLeave={() => onHover?.(null)}
            onFocus={() => onHover?.(it.cat)}
            onBlur={() => onHover?.(null)}
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            transition={springSoft}
            title={`${it.cat} · ${it.count} 部 · ${fmtNum(it.juan)} 卷`}
            className={cn(
              'group relative flex shrink-0 flex-col items-center justify-start pt-2 text-center transition-colors',
              on ? 'text-paper-hi' : 'text-paper-mute hover:text-paper/85'
            )}
            style={{ width: it.w }}
          >
            <span
              className="absolute inset-x-0 top-0 h-[2px] transition-colors"
              style={{ background: on ? CAT_TINT[it.cat] : 'rgba(231,223,208,.16)' }}
            />
            {wide ? (
              <>
                <span className="whitespace-nowrap font-kai text-[10.5px] leading-none tracking-[.1em]">{it.cat}</span>
                <span className="mt-1 font-sans text-[8.5px] leading-none tabular-nums opacity-70">{it.count}</span>
              </>
            ) : narrow ? (
              <span className="h-[6px] w-[2px] bg-paper/40" />
            ) : (
              <span className="font-kai text-[10px] leading-none">{CAT_META[it.cat].idx}</span>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}

/** 墙下的读法提示 */
export function WallHint({ total, focus }: { total: number; focus: string | null }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4, ease: EASE, delay: 0.5 }}
      className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 font-sans text-[10px] tracking-[.14em] text-paper-mute"
    >
      <span>全库 {total} 部 · 一屏在目</span>
      <span className="text-paper-dim">悬停看书名，点脊即读，点标尺收拢一函</span>
      {focus && (
        <span className="ml-auto font-kai text-[11px] tracking-[.12em] text-zhu-lit">
          已聚焦「{focus}」· 再点标尺退出
        </span>
      )}
    </motion.div>
  );
}