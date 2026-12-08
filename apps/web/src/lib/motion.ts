/**
 * 动效预设：全站动画只从这里取，避免每个组件各写一套 duration。
 * 动效的职责是「让人知道东西从哪来、到哪去」，不是炫技。
 */
import type { Transition, Variants } from 'framer-motion';

/** 统一缓动：快出慢收，像纸页翻动 */
export const EASE = [0.2, 0.75, 0.25, 1] as const;

export const DUR = {
  fast: 0.18,
  base: 0.32,
  slow: 0.52
} as const;

/** 书与卡片的抬升：略带过冲的弹簧 */
export const springSoft: Transition = { type: 'spring', stiffness: 260, damping: 26, mass: 0.7 };

/** 列表逐项进场：上限 14 项，避免长书墙拖太久 */
export const stagger = (i: number, step = 0.028, cap = 14): Transition => ({
  duration: DUR.base,
  ease: EASE,
  delay: Math.min(i, cap) * step
});

/** 常规淡入上浮 */
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: stagger(Number(i))
  })
};

/** 容器：子项依次进场 */
export const listStagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05, delayChildren: 0.04 } }
};

export const itemUp: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: DUR.base, ease: EASE } }
};

/** 书：静止 / 抽出 */
export const bookVariants: Variants = {
  rest: { y: 0 },
  hover: { y: -10, transition: springSoft }
};

/** 书下方的题解浮层 */
export const bookTip: Variants = {
  rest: { opacity: 0, y: 4, pointerEvents: 'none' },
  hover: { opacity: 1, y: 0, transition: { duration: DUR.fast, ease: EASE } }
};

/** 按压反馈 */
export const tapScale = { scale: 0.955 };

/** 抽屉/浮层：高度展开 */
export const expand = {
  initial: { height: 0, opacity: 0 },
  animate: { height: 'auto', opacity: 1, transition: { duration: DUR.base, ease: EASE } },
  exit: { height: 0, opacity: 0, transition: { duration: DUR.fast, ease: EASE } }
};

/** 页面切换：只淡入淡出，不做位移，避免与阅读器滚动打架 */
export const pageFade = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: DUR.fast } },
  exit: { opacity: 0, transition: { duration: 0.12 } }
};