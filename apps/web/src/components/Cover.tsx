import { cx } from '@vybe/ui';

const PALETTES = [
  ['#2B1E3F', '#7A2E4A'],
  ['#1D2B45', '#2F6E73'],
  ['#3A1F2B', '#A2473A'],
  ['#1F2A3A', '#5B4B8A'],
  ['#2A2238', '#B0603A'],
  ['#18303A', '#3D7A5A'],
];

function hash(s: string): number {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0;
  return Math.abs(h);
}

/**
 * Full-bleed cover. Uses the real photo when the business uploaded one; otherwise a calm
 * branded placeholder (never stock photos).
 */
export function Cover({
  src,
  seed,
  icon,
  alt,
  className,
  sizes = '(max-width: 640px) 100vw, 640px',
  priority,
}: {
  src: string | null;
  seed: string;
  icon?: string | null;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  if (src) {
    const base = src.replace(/\/\d+\.webp$/, '');
    const srcSet = src.endsWith('.webp')
      ? `${base}/320.webp 320w, ${base}/768.webp 768w, ${base}/1440.webp 1440w`
      : undefined;
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        srcSet={srcSet}
        sizes={sizes}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        className={cx('size-full bg-surface-raised object-cover', className)}
      />
    );
  }
  const [a, b] = PALETTES[hash(seed) % PALETTES.length] ?? PALETTES[0]!;
  return (
    <div
      role="img"
      aria-label={alt}
      className={cx(
        'relative flex size-full items-center justify-center overflow-hidden',
        className,
      )}
      style={{
        background: `radial-gradient(120% 90% at 85% 10%, ${b} 0%, ${a} 55%, #0E1220 100%)`,
      }}
    >
      <span className="select-none text-6xl opacity-80 drop-shadow-lg" aria-hidden>
        {icon ?? '✦'}
      </span>
    </div>
  );
}
