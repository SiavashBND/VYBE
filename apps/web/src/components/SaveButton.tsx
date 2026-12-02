'use client';
import { cx } from '@vybe/ui';
import { useFlag } from '@/lib/flags';
import { useSaved, type SaveTarget } from '@/lib/saved';
import { IconHeart } from './icons';

export function SaveButton({
  target,
  className,
  label,
}: {
  target: SaveTarget;
  className?: string;
  label?: boolean;
}) {
  const enabled = useFlag('planner');
  const { isSaved, toggle } = useSaved();
  if (!enabled) return null;
  const saved = isSaved(target);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!saved && 'vibrate' in navigator) navigator.vibrate?.(10);
        toggle(target);
      }}
      aria-pressed={saved}
      aria-label={saved ? 'حذف از ذخیره‌ها' : 'ذخیره'}
      className={cx(
        'inline-flex min-h-touch min-w-touch items-center justify-center gap-1.5 rounded-full transition-transform duration-fast active:scale-90',
        saved ? 'text-success' : 'text-text',
        className,
      )}
    >
      <IconHeart filled={saved} />
      {label && <span className="text-sm font-bold">{saved ? 'ذخیره شد' : 'ذخیره'}</span>}
    </button>
  );
}
