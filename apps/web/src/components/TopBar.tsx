/** 顶栏：品牌 + 导航 + 检索入口 + 库况 */
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { Search, BookOpen, PenLine, Info } from 'lucide-react';
import { fmtNum, type Stats } from '@all-history/shared';
import { cn } from '@/lib/utils';

const NAV = [
  { to: '/', label: '书架', icon: BookOpen },
  { to: '/notes', label: '批注簿', icon: PenLine },
  { to: '/about', label: '凡例', icon: Info }
];

export function TopBar({ stats }: { stats?: Stats }) {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(true);
        setTimeout(() => box.current?.focus(), 40);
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
    <header className="sticky top-0 z-30 border-b border-line-p bg-indigo/88 backdrop-blur-md">
      <div className="mx-auto flex h-[60px] max-w-[1400px] items-center gap-6 px-5">
        <Link to="/" className="group flex items-baseline gap-2.5">
          <span className="grid h-7 w-7 place-items-center bg-zhu font-kai text-[15px] leading-none text-paper-hi shadow-sm">
            史
          </span>
          <span className="font-kai text-[17px] tracking-[.34em] text-paper-hi">全史库</span>
          <span className="hidden font-sans text-[10px] tracking-[.18em] text-paper/30 sm:inline">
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
                  'flex items-center gap-1.5 px-3 py-1.5 font-sans text-[12px] tracking-[.1em] transition-colors',
                  isActive ? 'text-paper-hi' : 'text-paper/45 hover:text-paper/85'
                )
              }
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <button
            onClick={() => {
              setOpen((v) => !v);
              setTimeout(() => box.current?.focus(), 40);
            }}
            className="flex items-center gap-2 border-b border-line-p pb-0.5 font-sans text-[11.5px] text-paper/40 transition-colors hover:border-paper/35 hover:text-paper/80"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">检索原文</span>
            <kbd className="hidden rounded-sm bg-paper/10 px-1 text-[9px] text-paper/40 lg:inline">⌘K</kbd>
          </button>
          {stats && (
            <div className="hidden items-baseline gap-3 font-sans text-[10px] tracking-[.12em] text-paper/32 lg:flex">
              <span>
                <b className="font-normal tabular-nums text-paper/70">{stats.books}</b> 部
              </span>
              <span>
                <b className="font-normal tabular-nums text-paper/70">{fmtNum(stats.juan)}</b> 卷已录
              </span>
            </div>
          )}
        </div>
      </div>

      {open && (
        <div className="border-t border-line-p bg-indigo-deep/95">
          <form onSubmit={submit} className="mx-auto flex max-w-[1400px] items-center gap-3 px-5 py-3">
            <Search className="h-4 w-4 text-paper/35" />
            <input
              ref={box}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="输入人名、地名或原文片段，如「王安石」「赤壁」"
              className="h-8 flex-1 bg-transparent font-serif text-[15px] text-paper-hi outline-none placeholder:text-paper/22"
            />
            <button
              type="submit"
              className="bg-zhu/18 px-3 py-1.5 font-sans text-[11px] tracking-[.12em] text-paper-hi ring-1 ring-zhu/50 transition-colors hover:bg-zhu/32"
            >
              检索
            </button>
          </form>
        </div>
      )}
    </header>
  );
}