'use client';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from './cx';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'md' | 'lg' | 'sm';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  block?: boolean;
  icon?: ReactNode;
}

const variants: Record<Variant, string> = {
  // Accent is reserved for primary CTAs.
  primary: 'bg-accent text-accent-on font-bold shadow-soft',
  secondary: 'bg-surface-raised text-text border border-border',
  ghost: 'bg-transparent text-text hover:bg-surface-raised',
  danger: 'bg-transparent text-text border border-border hover:border-text-muted',
};
const sizes: Record<Size, string> = {
  sm: 'min-h-touch px-3 text-sm',
  md: 'min-h-touch px-4 text-base',
  lg: 'min-h-[52px] px-6 text-lg',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading,
  block,
  icon,
  className,
  children,
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(
        'inline-flex select-none items-center justify-center gap-2 rounded-button transition-[transform,opacity] duration-fast active:scale-[0.97] disabled:opacity-50',
        variants[variant],
        sizes[size],
        block && 'w-full',
        className,
      )}
    >
      {loading ? (
        <span
          className="size-4 animate-spin rounded-full border-2 border-current border-e-transparent"
          aria-hidden
        />
      ) : (
        icon
      )}
      {children}
    </button>
  );
}
