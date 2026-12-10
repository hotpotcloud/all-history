/** 卷末钤印（REQ-040）：滚到卷末，在纸页左下盖一枚「已讀」。
 *  只盖一次 —— 记在 prefs.stamped，不累计、不排行、不做成就。 */
import { useEffect, useRef, useState } from 'react';
import { PAGE } from '@/lib/constants';
import { usePrefs } from '@/stores/prefs';

interface Props {
  slug: string;
  juan: number;
}

type Phase = 'idle' | 'in' | 'out';

export function JuanSeal({ slug, juan }: Props) {
  const key = `${slug}#${juan}`;
  const done = usePrefs((s) => Boolean(s.stamped[key]));
  const mark = usePrefs((s) => s.markStamped);
  const sentinel = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');

  /** 哨兵：正文末尾放一个 1px 高的观察点，进入 60% 即算读完 */
  useEffect(() => {
    if (done || phase !== 'idle') return;
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (list) => {
        if (list.some((e) => e.isIntersecting)) {
          setPhase('in');
          mark(key);
          io.disconnect();
        }
      },
      { threshold: 0.6 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [key, done, mark, phase]);

  /** 停 1.6s 再收：留出看清的时间，但不让印一直压着正文 */
  useEffect(() => {
    if (phase !== 'in') return;
    const t = window.setTimeout(() => setPhase('out'), 1600);
    return () => window.clearTimeout(t);
  }, [phase]);

  return (
    <>
      {/* 哨兵给 8px 而不是 1px：滚到底时若只剩一丝，会被底部导航条压住判为不可见 */}
      <div ref={sentinel} aria-hidden className="h-2 w-full shrink-0" />
      {phase !== 'idle' && (
        <div
          aria-hidden
          className={phase === 'in' ? 'seal-stamp' : undefined}
          style={{
            position: 'fixed',
            left: 36,
            bottom: 96,
            width: PAGE.sealSize,
            height: PAGE.sealSize,
            zIndex: 30,
            border: '1.6px solid rgba(156,43,34,.78)',
            borderRadius: 2,
            display: 'grid',
            placeItems: 'center',
            writingMode: 'vertical-rl',
            fontFamily: 'var(--font-kai, "Kaiti SC", "KaiTi", serif)',
            fontSize: 13.5,
            fontWeight: 700,
            letterSpacing: '0.06em',
            lineHeight: 1.06,
            color: '#9C2B22',
            background: 'rgba(156,43,34,.05)',
            transform: 'rotate(-2.5deg)',
            opacity: phase === 'out' ? 0 : 0.88,
            transition: phase === 'out' ? 'opacity .4s ease' : undefined,
            pointerEvents: 'none'
          }}
        >
          已讀
        </div>
      )}
    </>
  );
}