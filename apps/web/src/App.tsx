/** 路由与外壳：阅读器全屏，其余页面共用顶栏 */
import { Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { TopBar } from '@/components/TopBar';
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

  return (
    <div className="min-h-screen">
      {!isReader && <TopBar stats={data?.stats} />}
      <Outlet />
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
              <p className="font-kai text-[15px] tracking-[.2em] text-paper/60">此页不在卷中</p>
            </div>
          }
        />
      </Route>
    </Routes>
  );
}