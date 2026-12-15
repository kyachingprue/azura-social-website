import {type ButtonHTMLAttributes, forwardRef} from 'react';
import {cn} from '@/src/lib/cn';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-gradient-to-r from-blue-600 to-cyan-600 text-white hover:from-blue-700 hover:to-cyan-700 shadow-xs',
  secondary:
    'bg-slate-100 text-slate-900 hover:bg-slate-200 hover:text-slate-950 dark:bg-[#132038] dark:text-slate-100 dark:hover:bg-[#1b2e52] dark:hover:text-white',
  outline:
    'border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 hover:text-slate-950 dark:border-slate-700 dark:bg-[#0B1426] dark:text-slate-100 dark:hover:bg-[#172847] dark:hover:text-white',
  ghost:
    'bg-transparent text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-200 dark:hover:bg-[#172847] dark:hover:text-white',
  danger:
    'bg-red-600 text-white hover:bg-red-700',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-xs',
  md: 'h-10 px-4 text-sm',
  lg: 'h-11 px-5 text-sm',
  icon: 'h-10 w-10 p-0',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({className, variant = 'primary', size = 'md', type = 'button', ...props}, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      />
    );
  }
);

Button.displayName = 'Button';
