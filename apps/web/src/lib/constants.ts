/** 前端统一常量：路由、存储键、阅读器尺寸、批注色、纸色主题。改这里即可全局生效 */

export const STORAGE_KEY = 'quanshi.v2';

/** 书目标称总卷数（二十四史及历代史籍合计，用于卷首文案） */
export const TOTAL_JUAN = 14773;

export const ROUTES = {
  shelf: '/',
  book: (slug: string) => `/book/${slug}`,
  reader: (slug: string, no?: number) => (no ? `/book/${slug}/${no}` : `/book/${slug}`),
  search: (q: string) => `/search?q=${encodeURIComponent(q)}`,
  notes: '/notes',
  about: '/about'
} as const;

/** 书墙：书的默认宽高与间距 */
export const BOOK = {
  w: 126,
  h: 180,
  /** 窄屏书墙尺寸：一屏稳定三列 */
  mobileW: 90,
  mobileH: 140,
  gapX: 20,
  gapY: 28,
  /** 书脊厚度公式的参数：14 + 22·log(n+1)/log(521)，夹在 14–38px */
  thickMin: 14,
  thickMax: 38,
  thickSpan: 22,
  thickBase: 521
} as const;

/** 阅读器排版 */
export const READER = {
  colMin: 18,
  colMax: 46,
  colDefault: 30,
  colStep: 2,
  lineMin: 1.5,
  lineMax: 2.6,
  lineDefault: 1.9,
  /** 竖排时两侧留白 */
  padV: '2.5rem',
  /** 窄屏竖排字号上限：只影响渲染，不改用户偏好 */
  colMobileMax: 26,
  /** 顶部工具栏高度，用于 scroll-mt 与锚点偏移 */
  toolbarH: 56
} as const;

/** 纸面颗粒（REQ-030）：内联 SVG 噪点，只铺正文与书架，不铺浮层 */
export const GRAIN = {
  /** 平铺边长，太大浪费显存，太小看得出重复 */
  tile: 180,
  baseFreq: 0.8,
  octaves: 2,
  /** 正文：刻本 / 素纸 / 青简，青简改 soft-light 避免发灰 */
  ink: { warm: 0.06, plain: 0.04, cool: 0.05 },
  /** 书架背景压得更淡，否则整屏在动 */
  shelf: 0.035,
  /** 青简混色模式 */
  coolBlend: 'soft-light'
} as const;

/** 投影（REQ-041）：光源固定左上 135°，所有偏移为正，不允许反向阴影 */
export const SHADOW = {
  s1: '2px 3px 8px rgba(23,22,20,.18)',
  s2: '4px 8px 20px rgba(23,22,20,.22)',
  /** 深底书墙上的书：主影 + 接地影 */
  book: '0 2px 3px rgba(0,0,0,.34), 2px 5px 14px rgba(0,0,0,.38)',
  /** 摊开的一页纸：贴地 + 落影 */
  page: '0 1px 2px rgba(0,0,0,.28), 3px 9px 26px rgba(0,0,0,.42)'
} as const;

/** 界行颜色随纸色（REQ-031），比墨线更淡一档，避免抢字 */
export const LEAF_RULE: Record<PaperKey, string> = {
  warm: 'rgba(138,106,74,.13)',
  plain: 'rgba(184,166,142,.11)',
  cool: 'rgba(107,127,122,.15)'
};

/** 纸页量值：与 docs/assets/ui-page-turn.png 对齐，改这里即改版式 */
export const PAGE = {
  /** 纸页左右页边：正文列与纸缘之间的空白（不是正文内边距，否则页码会错列） */
  gutter: 28,
  /** 纸宽占视口的比例，以及绝对上限：再宽就成满屏了，失去纸的感觉 */
  availRatio: 0.88,
  maxPaperW: 1160,
  /** 每叶列数由「可用宽 ÷ 列宽」自动排，夹在这个区间 */
  colsMin: 4,
  colsMax: 30,
  /** 页脚钤印边长 */
  sealSize: 40
} as const;

/** 书脚：竖排纸页底部的页码带，高 34 即一行正文的呼吸 */
export const FOOT = { h: 34 } as const;

/** 书签带：书封下缘垂出的朱色绸带（REQ-037） */
export const RIBBON = {
  w: 10,
  h: 30,
  /** 距书封右缘的距离，落在书口一侧 */
  offsetRight: 26
} as const;

/** 批注四色：朱、赭、青、墨 */
export const ANNO_COLORS = [
  { key: 'zhu', name: '朱', dot: '#9C2B22', bg: 'rgba(156,43,34,.20)' },
  { key: 'ochre', name: '赭', dot: '#A9762B', bg: 'rgba(169,118,43,.22)' },
  { key: 'indigo', name: '青', dot: '#2B5D7A', bg: 'rgba(43,93,122,.22)' },
  { key: 'ink', name: '墨', dot: '#4A463C', bg: 'rgba(74,70,60,.20)' }
] as const;

export type AnnoKey = (typeof ANNO_COLORS)[number]['key'];

/** 纸色三调：仿宋刻本偏黄 / 素白 / 微青 */
export const PAPER_TONES = {
  warm: { name: '刻本', bg: '#E7DFD0', hi: '#F1EADC', lo: '#D9CFBC', ink: '#171614' },
  plain: { name: '素纸', bg: '#EDEAE3', hi: '#F7F5F0', lo: '#DFDBD1', ink: '#1B1A18' },
  cool: { name: '青简', bg: '#DEE3DE', hi: '#EDF1EC', lo: '#CBD3CC', ink: '#161A18' }
} as const;

export type PaperKey = keyof typeof PAPER_TONES;

/**
 * 正文字体（REQ-059）。全部开源可商用，自托管在 /fonts，按需加载：
 * 默认 system 走系统栈零成本；其余两款由 tools/fonts/build-fonts.py 切成
 * 常用（GB2312 一级）+ 扩展（二级）两片，选中才下载。
 */
export const FONTS = {
  system: {
    name: '系统宋体',
    note: '零下载 · 各设备略有差异',
    family: '"Songti SC", "SimSun", "STSong", Georgia, serif',
    kb: 0,
    license: '随系统'
  },
  song: {
    name: '思源宋体',
    note: '刻本感 · 横细竖粗，最像古书',
    family: '"Quanshi Song", "Songti SC", "SimSun", serif',
    kb: 678,
    license: 'OFL 1.1'
  },
  kai: {
    name: '霞鹜文楷',
    note: '楷体 · 温润易读，长文不累',
    family: '"Quanshi Kai", "Kaiti SC", "KaiTi", serif',
    kb: 862,
    license: 'OFL 1.1'
  }
} as const;

export type FontKey = keyof typeof FONTS;

/** 各字体的行距微调：楷体字面小、笔画轻，需要更松一点才不挤 */
export const FONT_LINE_ADJUST: Record<FontKey, number> = {
  system: 0,
  song: 0,
  kai: 0.12
};

/** 检索：单页条数与防抖 */
export const SEARCH = {
  limit: 24,
  debounce: 320,
  minLen: 1
} as const;

/** 书脊墙（REQ-050）：177 部压成一屏，宽度按卷数，高度按卷数，簇间留缝 */
export const SPINE = {
  /** 基准宽度：177 部 × 约 6px ≈ 一屏 */
  base: 5.8,
  wMin: 4.6,
  wMax: 15,
  /** 墙面高度区间：薄书矮、巨帙高，底边对齐 */
  hMin: 116,
  hMax: 262,
  gap: 2.2,
  /** 簇间距 */
  caseGap: 9,
  /** 悬停抬升与聚光 */
  lift: 12,
  dim: 0.22,
  /** 抬升过渡：参数集中在这里，别在组件里写时长 */
  ms: 190,
  ease: 'cubic-bezier(.2,.75,.25,1)',
  /** 入场：逐条错峰，总时长不超过 0.75s */
  riseMs: 480,
  riseStep: 0.0035,
  riseCap: 0.72,
  /** 悬停卡尺寸 */
  cardW: 236,
  cardCoverW: 86,
  fade: 28
} as const;

/** 十五函的色标：暗底上都能辨，不靠亮度只靠色相区分 */
export const CAT_TINT: Record<string, string> = {
  正史: '#A6392F',
  补史: '#96562B',
  编年: '#A98A2E',
  纪事本末: '#4A7358',
  别史: '#2E6577',
  政书: '#3B527F',
  地理: '#35707A',
  史评: '#6B4B72',
  目录: '#8A6A4A',
  传记: '#6E6A5E',
  杂史: '#7A5236',
  演义: '#8E3A2E',
  小说: '#A34E45',
  笔记: '#4E5A6B',
  民国: '#55606E'
};

/** 快速跳面板 */
export const JUMP = {
  max: 10,
  debounce: 0
} as const;

/** 批注簿筛选 */
export const NOTE_FILTERS = ['全部', '朱', '赭', '青', '墨'] as const;