/**
 * 快速跳（REQ-055）：不想打字也能到书。
 * 打开即给一份结构化列表（朝代 / 分类两排筛选），打一两个字就收窄；上下键选，回车进。
 * 它替代的是"翻几千像素找一本书"，不是全文检索（那是 /search）。
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, X } from 'lucide-react';
import type { Book } from '@all-history/shared';
import { CAT_ORDER, DYNAXIS, fmtNum, spanOf } from '@all-history/shared';
import { CAT_TINT, JUMP } from '@/lib/constants';
import { DUR, EASE } from '@/lib/motion';
import { cn } from '@/lib/utils';

/** 朝代轴里常被用到的几个，先给一排，其余收进横滑 */
const DYN_QUICK = ['上古', '汉', '三国', '唐', '宋', '明', '清', '民国'];

export function JumpPanel({
  books,
  open,
  onClose,
  onOpen
}: {
  books: Book[];
  open: boolean;
  onClose: () => void;
  onOpen: (b: Book) => void;
}) {
  const [q, setQ] = useState('');
  const [dyn, setDyn] = useState<string | null>(null);
  const [cat, setCat] = useState<string | null>(null);
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQ('');
    setSel(0);
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, [open]);

  const pool = useMemo(() => {
    let arr = books;
    if (cat) arr = arr.filter((b) => b.cat === cat);
    if (dyn) {
      const node = DYNAXIS.find(([l]) => l === dyn);
      if (node) {
        const [, a, z] = node;
        arr = arr.filter((b) => {
          const s = spanOf(b.dyn);
          return s ? s[0] <= z && s[1] >= a : false;
        });
      }
    }
    const k = q.trim();
    if (k) arr = arr.filter((b) => b.name.includes(k) || (b.author || '').includes(k) || b.slug.includes(k.toLowerCase()));
    return [...arr].sort((x, y) => (x.ord || 0) - (y.ord || 0));
  }, [books, cat, dyn, q]);

  const list = pool.slice(0, JUMP.max);

  useEffect(() => setSel(0), [q, cat, dyn]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSel((s) => Math.min(list.length - 1, s + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSel((s) => Math.max(0, s - 1));
    } else if (e.key === 'Enter') {
      const b = list[sel];
      if (b) {
        e.preventDefault();
        onOpen(b);
      }
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="jump"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: DUR.fast } }}
          className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh] backdrop-blur-[3px]"
          style={{ background: 'rgba(6,16,26,.80)' }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, transition: { duration: DUR.fast, ease: EASE } }}
            transition={{ duration: 0.26, ease: EASE }}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={onKey}
            className="w-full max-w-[640px]"
            style={{
              /* 用内联底色而不是任意值类：面板必须实底，否则书脊会透上来把字吃掉 */
              background: '#12293A',
              boxShadow: '0 0 0 1px rgba(231,223,208,.18), 0 28px 68px rgba(0,0,0,.62)'
            }}
          >
            {/* 输入 */}
            <div className="flex items-center gap-3 px-4 py-3.5" style={{ boxShadow: 'inset 0 -1px 0 rgba(231,223,208,.12)' }}>
              <Search className="h-4 w-4 shrink-0 text-paper-mute" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="书名或作者，一两个字就够"
                className="min-w-0 flex-1 bg-transparent font-kai text-[15px] tracking-wide text-paper-hi outline-none placeholder:font-sans placeholder:text-[12px] placeholder:tracking-[.1em] placeholder:text-paper-mute"
              />
              <span className="shrink-0 font-sans text-[9.5px] tracking-[.14em] text-paper-dim">ESC 关闭</span>
              <button type="button" onClick={onClose} className="shrink-0 text-paper-mute transition-colors hover:text-paper-hi">
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 朝代 */}
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto px-4 py-2.5">
              <span className="mr-1 shrink-0 font-sans text-[9px] tracking-[.2em] text-paper-dim">朝代</span>
              {DYN_QUICK.map((d) => {
                const on = dyn === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDyn(on ? null : d)}
                    className={cn(
                      'shrink-0 px-2 py-[3px] font-kai text-[11.5px] tracking-[.1em] transition-colors',
                      on ? 'bg-paper/[.16] text-paper-hi' : 'text-paper-mute hover:bg-paper/[.07] hover:text-paper/85'
                    )}
                  >
                    {d}
                  </button>
                );
              })}
            </div>

            {/* 分类 */}
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto px-4 pb-3">
              <span className="mr-1 shrink-0 font-sans text-[9px] tracking-[.2em] text-paper-dim">函目</span>
              {CAT_ORDER.map((c) => {
                const on = cat === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCat(on ? null : c)}
                    className={cn(
                      'flex shrink-0 items-center gap-1.5 px-2 py-[3px] font-kai text-[11.5px] tracking-[.1em] transition-colors',
                      on ? 'bg-paper/[.16] text-paper-hi' : 'text-paper-mute hover:bg-paper/[.07] hover:text-paper/85'
                    )}
                  >
                    <span className="h-[6px] w-[3px]" style={{ background: CAT_TINT[c] ?? '#7A5236' }} />
                    {c}
                  </button>
                );
              })}
            </div>

            {/* 结果 */}
            <div style={{ boxShadow: 'inset 0 1px 0 rgba(231,223,208,.12)' }} className="px-2 py-2">
              {list.length === 0 && (
                <p className="px-3 py-6 text-center font-kai text-[12.5px] tracking-[.16em] text-paper-mute">
                  这一函里没有匹配的书
                </p>
              )}
              {list.map((b, i) => {
                const on = i === sel;
                return (
                  <button
                    key={b.slug}
                    type="button"
                    onMouseEnter={() => setSel(i)}
                    onClick={() => onOpen(b)}
                    className={cn(
                      'flex w-full items-center gap-3 px-3 py-[7px] text-left transition-colors',
                      on ? 'bg-paper/[.12]' : 'hover:bg-paper/[.06]'
                    )}
                  >
                    <span className="h-[18px] w-[2px] shrink-0" style={{ background: CAT_TINT[b.cat] ?? '#7A5236' }} />
                    <span className="min-w-0 flex-1 truncate font-kai text-[14px] tracking-wide text-paper-hi">
                      {b.name}
                    </span>
                    <span className="shrink-0 font-sans text-[10px] text-paper/55">
                      {b.author || '佚名'} · {b.dyn}
                    </span>
                    <span className="w-[54px] shrink-0 text-right font-sans text-[9.5px] tabular-nums text-paper-mute">
                      {fmtNum(b.juan)} 卷
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between px-4 py-2 font-sans text-[9.5px] tracking-[.14em] text-paper-dim">
              <span>
                {pool.length} 部命中{pool.length > JUMP.max && ` · 显示前 ${JUMP.max}`}
              </span>
              <span>↑↓ 选 · ↵ 进</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}