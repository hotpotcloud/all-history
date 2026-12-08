import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap font-sans transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zhu disabled:pointer-events-none disabled:opacity-45',
  {
    variants: {
      variant: {
        default: 'bg-zhu/15 text-paper-hi ring-1 ring-zhu/55 hover:bg-zhu/28',
        ghost: 'text-paper/82 hover:text-paper-hi hover:bg-paper/[.06]',
        outline: 'ring-1 ring-line-p text-paper/80 hover:ring-paper/40 hover:text-paper-hi',
        paper: 'bg-paper-hi text-ink ring-1 ring-ink/20 hover:bg-white',
        ink: 'bg-ink text-paper-hi hover:bg-ink/85'
      },
      size: {
        default: 'h-9 px-4 text-[12.5px] tracking-[.1em]',
        sm: 'h-8 px-3 text-[11.5px] tracking-[.08em]',
        lg: 'h-11 px-6 text-[13px] tracking-[.12em]',
        icon: 'h-9 w-9'
      }
    },
    defaultVariants: { variant: 'default', size: 'default' }
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  }
);
Button.displayName = 'Button';

export { buttonVariants };