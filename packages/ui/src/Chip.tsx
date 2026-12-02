'use client';
import type { ButtonHTMLAttributes } from 'react';
import { cx } from './cx';

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

/** Toggle chip. Active state is one of the few places the accent appears. */
export function Chip({ active, className, ...rest }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      {...rest}
      className={cx(
        'inline-flex min-h-touch shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-sm transition-colors duration-fast',
        active
          ? 'border-transparent bg-accent font-bold text-accent-on'
          : 'border-border bg-surface text-text hover:border-text-muted',
        className,
      )}
    />
  );
}
