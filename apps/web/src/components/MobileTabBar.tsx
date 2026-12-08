/** 移动端底部 Tab 栏：独立于桌面顶栏导航，浮起式圆角 dock + 滑动选中态 */
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BookOpen, Search, PenLine, Info } from 'lucide-react';
import { springSoft } from '@/lib/motion';
import { cn } from '@/lib/utils';

const TABS = [
  { key: 'shelf', to: '/', label: '书架', icon: BookOpen },
  { key: 'search', to: '/search', label: '检索', icon: Search },
  { key: 'notes', to: '/notes', label: '批注', icon: PenLine },
  { key: 'about', to: '/about', label: '凡例', icon: Info }
] as const;

function activeKey(pathname: string): string {
  if (pathname === '/' || pathname.startsWith('/book')) return 'shelf';
  if (pathname.startsWith('/search')) return 'search';
  if (pathname.startsWith('/notes')) return 'notes';
  if (pathname.startsWith('/about')) return 'about';
  return 'shelf';
}

export function MobileTabBar() {
  const { pathname } = useLocation();
  const active = activeKey(pathname);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-[calc(0.5rem_+_env(safe-area-inset-bottom))] before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-10 before:bg-gradient-to-t before:from-indigo-deep/85 before:to-transparent md:hidden">
      <nav
        aria-label="移动端导航"
        className="pointer-events-auto flex w-full max-w-md items-stretch justify-around rounded-2xl border border-line-p bg-indigo-deep/95 p-1 shadow-[0_10px_30px_-12px_rgba(0,0,0,.7)] backdrop-blur-xl"
      >
        {TABS.map(({ key, to, label, icon: Icon }) => {
          const on = key === active;
          return (
            <Link
              key={key}
              to={to}
              aria-current={on ? 'page' : undefined}
              className={cn(
                'relative flex flex-1 flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 transition active:scale-95',
                on ? 'text-zhu-lit' : 'text-paper-mute active:text-paper-dim'
              )}
            >
              {on && (
                <motion.span
                  layoutId="tab-pill"
                  transition={springSoft}
                  className="absolute inset-0 rounded-xl bg-paper/[.07]"
                  style={{ boxShadow: 'inset 0 0 0 1px rgba(208,101,90,.28)' }}
                />
              )}
              <Icon className="relative z-10 h-[18px] w-[18px]" strokeWidth={on ? 2.2 : 1.8} />
              <span className="relative z-10 font-sans text-[9.5px] tracking-[.08em]">{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
