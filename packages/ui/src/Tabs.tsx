'use client';
import { cx } from './cx';

export interface TabsProps<T extends string> {
  value: T;
  onChange: (v: T) => void;
  items: Array<{ value: T; label: string }>;
  className?: string;
}

/** Segmented control. */
export function Tabs<T extends string>({ value, onChange, items, className }: TabsProps<T>) {
  return (
    <div role="tablist" className={cx('flex gap-1 rounded-button bg-surface p-1', className)}>
      {items.map((it) => (
        <button
          key={it.value}
          role="tab"
          aria-selected={value === it.value}
          onClick={() => onChange(it.value)}
          className={cx(
            'min-h-touch flex-1 rounded-[10px] px-3 text-sm transition-colors duration-fast',
            value === it.value ? 'bg-surface-raised font-bold text-text' : 'text-text-muted',
          )}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}
