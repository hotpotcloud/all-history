/** 顶栏：品牌 + 导航 + 检索浮层（展开有动效，⌘K 唤起） */
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, BookOpen, PenLine, Info, Menu, X } from 'lucide-react';
import { fmtNum, type Stats } from '@all-history/shared';
import { DUR, EASE, expand, tapScale } from '@/lib/motion';
import { cn } from '@/lib/utils';

const NAV = [
  { to: '/', label: '书架', icon: BookOpen },
  { to: '/notes', label: '批注簿', icon: PenLine },
  { to: '/about', label: '凡例', icon: Info }
];

export function TopBar({ stats }: { stats?: Stats }) {
  const nav = useNavigate();
  const { pathname } = useLocation();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const box = useRef<HTMLInputElement>(null);

  /** 切页后收起移动端菜单 */
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(true);
        setTimeout(() => box.current?.focus(), 60);
      }
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = q.trim();
    if (!v) return;
    nav(`/search?q=${encodeURIComponent(v)}`);
    setOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-line-p bg-indigo/95 backdrop-blur-md">
      <div className="mx-auto flex h-[60px] max-w-[1400px] items-center gap-6 px-5">
        <Link to="/" className="group flex items-baseline gap-2.5">
          <motion.span
            whileHover={{ rotate: -6, scale: 1.06 }}
            whileTap={tapScale}
            transition={{ type: 'spring', stiffness: 320, damping: 20 }}
            className="grid h-7 w-7 place-items-center bg-zhu font-kai text-[15px] leading-none text-paper-hi shadow-sm"
          >
            史
          </motion.span>
          <span className="font-kai text-[17px] tracking-[.34em] text-paper-hi">全史库</span>
          <span className="hidden font-sans text-[10px] tracking-[.18em] text-paper-mute sm:inline">
            二十四史 · 历代史籍
          </span>
        </Link>

        <nav className="ml-4 hidden items-center gap-1 md:flex">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cn(
                  'group relative flex items-center gap-1.5 px-3 py-1.5 font-sans text-[12px] tracking-[.1em] transition-colors',
                  isActive ? 'text-paper-hi' : 'text-paper-dim hover:text-paper-hi'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                  <span
                    className={cn(
                      'absolute inset-x-3 -bottom-0.5 h-px origin-left bg-zhu-lit transition-transform duration-300',
                      isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                    )}
                  />
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <motion.button
            whileTap={tapScale}
            onClick={() => {
              setOpen((v) => !v);
              setTimeout(() => box.current?.focus(), 60);
            }}
            className="flex items-center gap-2 border-b border-line-p pb-0.5 font-sans text-[11.5px] text-paper-dim transition-colors hover:border-paper/35 hover:text-paper-hi"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">检索原文</span>
            <kbd className="hidden rounded-sm bg-paper/10 px-1 text-[9px] text-paper-mute lg:inline">⌘K</kbd>
          </motion.button>

          <motion.button
            whileTap={tapScale}
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? '收起菜单' : '打开菜单'}
            aria-expanded={menuOpen}
            className="grid h-8 w-8 place-items-center text-paper-dim transition-colors hover:text-paper-hi md:hidden"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </motion.button>

          {stats && (
            <div className="hidden items-baseline gap-3 font-sans text-[10px] tracking-[.12em] text-paper-mute lg:flex">
              <span>
                <b className="font-normal tabular-nums text-paper/85">{stats.books}</b> 部
              </span>
              <span>
                <b className="font-normal tabular-nums text-paper/85">{fmtNum(stats.juan)}</b> 卷已录
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 移动端导航：桌面导航在窄屏隐藏，这里补上 */}
      <AnimatePresence initial={false}>
        {menuOpen && (
          <motion.nav
            key="mobile-nav"
            variants={expand}
            initial="initial"
            animate="animate"
            exit="exit"
            className="overflow-hidden border-t border-line-p bg-indigo-deep/95 md:hidden"
          >
            <div className="mx-auto max-w-[1400px] px-3 py-1">
              {NAV.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 px-2 py-3 font-sans text-[13px] tracking-[.14em] transition-colors',
                      isActive ? 'text-paper-hi' : 'text-paper-dim hover:text-paper-hi'
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon className="h-4 w-4" />
                      {label}
                      {isActive && <span className="ml-auto h-1 w-1 rounded-full bg-zhu-lit" />}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="searchbar"
            variants={expand}
            initial="initial"
            animate="animate"
            exit="exit"
            className="overflow-hidden border-t border-line-p bg-indigo-deep/95"
          >
            <form onSubmit={submit} className="mx-auto flex max-w-[1400px] items-center gap-3 px-5 py-3">
              <motion.span
                initial={{ rotate: -20, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                transition={{ duration: DUR.base, ease: EASE }}
                className="grid place-items-center"
              >
                <Search className="h-4 w-4 text-paper-mute" />
              </motion.span>
              <input
                ref={box}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="输入人名、地名或原文片段，如「王安石」「赤壁」"
                className="h-8 flex-1 bg-transparent font-serif text-[15px] text-paper-hi outline-none placeholder:text-paper-mute/80"
              />
              <motion.button
                whileTap={tapScale}
                type="submit"
                className="bg-zhu/22 px-3 py-1.5 font-sans text-[11px] tracking-[.12em] text-paper-hi ring-1 ring-zhu/55 transition-colors hover:bg-zhu/35"
              >
                检索
              </motion.button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}