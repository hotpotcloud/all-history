import * as React from 'react';
import { cn } from '@/lib/utils';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'h-9 w-full bg-transparent px-1 font-sans text-[13px] text-paper-hi placeholder:text-paper-mute',
        'border-b border-line-p outline-none transition-colors focus:border-zhu/70',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

export function Badge({
  children,
  className,
  tone = 'plain'
}: {
  children: React.ReactNode;
  className?: string;
  tone?: 'plain' | 'zhu' | 'mute';
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-1.5 py-0.5 font-sans text-[10px] leading-none tracking-[.08em]',
        tone === 'zhu' && 'bg-zhu/15 text-zhu ring-1 ring-zhu/40',
        tone === 'plain' && 'bg-paper/[.06] text-paper/82 ring-1 ring-line-p',
        tone === 'mute' && 'text-paper-mute',
        className
      )}
    >
      {children}
    </span>
  );
}

export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={cn('animate-pulse bg-paper/[.07]', className)} style={style} />;
}