/** 路由与外壳：阅读器全屏，其余页面共用顶栏。
 *  切页淡入用 CSS animation 而非 motion —— CSS 动画结束后不留 opacity/will-change，
 *  否则会创建层叠上下文，把立体书的 preserve-3d 展平成平面。 */
import { useEffect } from 'react';
import { Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { TopBar } from '@/components/TopBar';
import { MobileTabBar } from '@/components/MobileTabBar';
import { cn } from '@/lib/utils';
import Shelf from '@/routes/Shelf';
import BookPage from '@/routes/BookPage';
import Reader from '@/routes/Reader';
import SearchPage from '@/routes/SearchPage';
import NotesPage from '@/routes/NotesPage';
import AboutPage from '@/routes/AboutPage';

function Shell() {
  const { pathname } = useLocation();
  const isReader = /^\/book\/[^/]+\/\d+\/?$/.test(pathname);
  const { data } = useQuery({ queryKey: ['books'], queryFn: api.books, staleTime: 60_000 });

  /** 除书架外，进页都从顶开始；书架由 useScrollRestore 自己决定落点 */
  useEffect(() => {
    if (pathname !== '/') window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-screen">
      {!isReader && <TopBar stats={data?.stats} />}
      {/* 阅读器自带滚动容器，不做位移过渡，避免与滚动位置打架 */}
      <div
        key={isReader ? 'reader' : pathname}
        className={cn('animate-page', !isReader && 'pb-[calc(76px_+_env(safe-area-inset-bottom))] md:pb-0')}
      >
        <Outlet />
      </div>
      {!isReader && <MobileTabBar />}
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route path="/" element={<Shelf />} />
        <Route path="/book/:slug" element={<BookPage />} />
        <Route path="/book/:slug/:no" element={<Reader />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/notes" element={<NotesPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route
          path="*"
          element={
            <div className="mx-auto max-w-md px-6 py-24 text-center">
              <p className="font-kai text-[15px] tracking-[.2em] text-paper/70">此页不在卷中</p>
            </div>
          }
        />
      </Route>
    </Routes>
  );
}