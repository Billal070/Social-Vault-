import * as React from 'react';
import { cn } from '@/lib/utils';

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      className={cn(
        'flex h-10 w-full rounded-xl border border-sv-outline-variant bg-sv-surface-lowest px-3.5 py-2 text-sm text-sv-on-surface placeholder:text-sv-outline focus-visible:outline-none focus-visible:border-sv-primary focus-visible:ring-1 focus-visible:ring-sv-primary disabled:cursor-not-allowed disabled:opacity-50 transition-colors',
        className,
      )}
      ref={ref}
      {...props}
    />
  ),
);
Input.displayName = 'Input';

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    className={cn(
      'flex min-h-[96px] w-full rounded-xl border border-sv-outline-variant bg-sv-surface-lowest px-3.5 py-2.5 text-sm text-sv-on-surface placeholder:text-sv-outline focus-visible:outline-none focus-visible:border-sv-primary focus-visible:ring-1 focus-visible:ring-sv-primary disabled:cursor-not-allowed disabled:opacity-50 transition-colors',
      className,
    )}
    ref={ref}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export { Input, Textarea };
