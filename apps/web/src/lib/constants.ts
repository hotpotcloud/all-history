/** 前端统一常量：路由、存储键、阅读器尺寸、批注色、纸色主题。改这里即可全局生效 */

export const STORAGE_KEY = 'quanshi.v2';

/** 书目标称总卷数（二十四史及历代史籍合计，用于卷首文案） */
export const TOTAL_JUAN = 12695;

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

/** 检索：单页条数与防抖 */
export const SEARCH = {
  limit: 24,
  debounce: 320,
  minLen: 1
} as const;

/** 批注簿筛选 */
export const NOTE_FILTERS = ['全部', '朱', '赭', '青', '墨'] as const;