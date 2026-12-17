/** 阅读偏好与批注：本地持久化（localStorage），跨章节保留用户的阅读习惯 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { READER, STORAGE_KEY, type AnnoKey, type FontKey, type PaperKey } from '@/lib/constants';

export type Layout = 'v' | 'h'; // v 竖排 / h 横排

/** 默认横排；用户手动切换后按偏好持久化覆盖 */
const initialLayout: Layout = 'h';

export interface Annotation {
  id: string;
  book: string;
  juan: number;
  /** 选中的原文 */
  text: string;
  note: string;
  /** 段落下标 + 段内起止，用于回找 */
  block: number;
  start: number;
  end: number;
  color: AnnoKey;
  at: number;
}

export interface Bookmark {
  id: string;
  book: string;
  juan: number;
  juanTitle: string;
  label: string;
  /** 段落锚点：block 段序，offset 段内字符偏移；与版式无关，切换竖横后仍准 */
  block: number;
  offset: number;
  at: number;
}

export interface LastRead {
  book: string;
  juan: number;
  juanTitle: string;
  at: number;
}

interface PrefsState {
  layout: Layout;
  /** 竖排每列字数（13–44），横排即字号 */
  colSize: number;
  lineHeight: number;
  /** 纸色：仿宋刻本偏黄，也可以调冷 */
  paperTone: PaperKey;
  /** 正文字体（REQ-059）：默认系统栈，零下载 */
  font: FontKey;
  annotations: Annotation[];
  bookmarks: Bookmark[];
  last: LastRead | null;
  /** 每卷的阅读锚点，键 `slug#no` → { b: 段序, o: 段内偏移 } */
  pos: Record<string, { b: number; o: number }>;
  /** 已盖过钤印的卷，键 `slug#no`：同一卷只盖一次 */
  stamped: Record<string, true>;

  setLayout: (l: Layout) => void;
  toggleLayout: () => void;
  setColSize: (n: number) => void;
  setLineHeight: (n: number) => void;
  setPaperTone: (t: PaperKey) => void;
  setFont: (f: FontKey) => void;
  addAnnotation: (a: Omit<Annotation, 'id' | 'at'>) => void;
  removeAnnotation: (id: string) => void;
  addBookmark: (b: Omit<Bookmark, 'id' | 'at'>) => boolean;
  removeBookmark: (id: string) => void;
  setLast: (l: LastRead) => void;
  setPos: (key: string, b: number, o?: number) => void;
  markStamped: (key: string) => void;
}

export const usePrefs = create<PrefsState>()(
  persist(
    (set, get) => ({
      layout: initialLayout,
      colSize: READER.colDefault,
      lineHeight: READER.lineDefault,
      paperTone: 'warm',
      font: 'system',
      annotations: [],
      bookmarks: [],
      last: null,
      pos: {},
      stamped: {},

      setLayout: (layout) => set({ layout }),
      toggleLayout: () => set({ layout: get().layout === 'v' ? 'h' : 'v' }),
      setColSize: (colSize) => set({ colSize }),
      setLineHeight: (lineHeight) => set({ lineHeight }),
      setPaperTone: (paperTone) => set({ paperTone }),
      setFont: (font) => set({ font }),

      addAnnotation: (a) =>
        set((s) => ({
          annotations: [{ ...a, id: `a${Date.now()}${Math.random().toString(36).slice(2, 6)}`, at: Date.now() }, ...s.annotations]
        })),
      removeAnnotation: (id) => set((s) => ({ annotations: s.annotations.filter((x) => x.id !== id) })),

      addBookmark: (b) => {
        const dup = get().bookmarks.some((x) => x.book === b.book && x.juan === b.juan && x.block === b.block);
        if (dup) return false;
        set((s) => ({
          bookmarks: [{ ...b, id: `b${Date.now()}${Math.random().toString(36).slice(2, 6)}`, at: Date.now() }, ...s.bookmarks]
        }));
        return true;
      },
      removeBookmark: (id) => set((s) => ({ bookmarks: s.bookmarks.filter((x) => x.id !== id) })),

      setLast: (last) => set({ last }),
      setPos: (key, b, o = 0) => set((s) => ({ pos: { ...s.pos, [key]: { b, o } } })),
      markStamped: (key) => set((s) => (s.stamped[key] ? s : { stamped: { ...s.stamped, [key]: true } }))
    }),
    {
      name: STORAGE_KEY,
      version: 5,
      /** v3：默认版式改为横排；v4：加 stamped（钤印记录）；v5：加 font（正文字体） */
      migrate: (persisted, version) => {
        const s = persisted as Partial<PrefsState>;
        if (version < 3) s.layout = 'h';
        if (!s.stamped) s.stamped = {};
        if (!s.font) s.font = 'system';
        return s as PrefsState;
      },
      partialize: (s) => ({
        layout: s.layout,
        colSize: s.colSize,
        lineHeight: s.lineHeight,
        paperTone: s.paperTone,
        font: s.font,
        annotations: s.annotations,
        bookmarks: s.bookmarks,
        last: s.last,
        pos: s.pos,
        stamped: s.stamped
      })
    }
  )
);