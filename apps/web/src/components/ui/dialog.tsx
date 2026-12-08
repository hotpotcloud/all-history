import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export function DialogContent({
  className,
  children,
  title,
  side = 'right'
}: {
  className?: string;
  children: React.ReactNode;
  title: string;
  side?: 'right' | 'center';
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-indigo-deep/70 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
      <DialogPrimitive.Content
        className={cn(
          'fixed z-50 bg-[#F2EBDD] text-ink shadow-2xl focus:outline-none',
          'data-[state=open]:animate-in data-[state=closed]:animate-out',
          side === 'right'
            ? 'right-0 top-0 h-full w-full border-l border-ink/15 data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right sm:w-[min(420px,88vw)]'
            : 'left-1/2 top-1/2 w-[min(560px,92vw)] -translate-x-1/2 -translate-y-1/2 border border-ink/15 p-6 data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
          className
        )}
      >
        <DialogPrimitive.Title className="px-5 py-4 font-kai text-[15px] tracking-[.24em] text-ink/80 ring-1 ring-inset ring-ink/10">
          {title}
        </DialogPrimitive.Title>
        <DialogPrimitive.Close className="absolute right-4 top-4 text-ink/62 transition-colors hover:text-zhu">
          <X className="h-4 w-4" />
          <span className="sr-only">关闭</span>
        </DialogPrimitive.Close>
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

