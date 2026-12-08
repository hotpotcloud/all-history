/** 媒体查询：用于在窄屏切换书墙尺寸等需要 JS 计算的布局 */
import { useEffect, useState } from 'react';

/** 与 Tailwind 的 sm 断点保持一致：<640px 视为手机 */
export const MOBILE_QUERY = '(max-width: 639px)';

export function useMediaQuery(query: string): boolean {
  const [match, setMatch] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(query).matches
  );

  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setMatch(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [query]);

  return match;
}
