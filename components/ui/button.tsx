import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sv-primary focus-visible:ring-offset-2 focus-visible:ring-offset-sv-surface disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] cursor-pointer',
  {
    variants: {
      variant: {
        default:
          'bg-sv-primary-container text-sv-on-primary-container hover:brightness-110',
        emerald:
          'bg-sv-secondary-container text-sv-on-secondary-container hover:brightness-110',
        secondary:
          'bg-sv-surface-high text-sv-on-surface border border-sv-outline-variant hover:bg-sv-surface-bright',
        outline:
          'border border-sv-outline-variant bg-transparent text-sv-on-surface hover:bg-sv-surface-high',
        ghost:
          'bg-transparent text-sv-on-surface-variant hover:text-sv-on-surface hover:bg-sv-surface-high',
        destructive:
          'bg-sv-error-container text-sv-on-error-container hover:brightness-110',
        link: 'text-sv-primary underline-offset-4 hover:underline p-0 h-auto',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 rounded-lg px-3 text-xs',
        lg: 'h-11 rounded-xl px-6 text-sm',
        icon: 'h-9 w-9 rounded-xl',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';

export { Button, buttonVariants };
