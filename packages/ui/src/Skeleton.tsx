import { cx } from './cx';

/** Placeholder block shown instead of spinners. Shimmer stops with reduced motion. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cx(
        'animate-pulse rounded-card bg-surface-raised motion-reduce:animate-none',
        className,
      )}
    />
  );
}
