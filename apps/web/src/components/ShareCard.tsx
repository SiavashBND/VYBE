'use client';
import type { StampProgress } from '@vybe/shared';
import { Button, Skeleton, Tabs } from '@vybe/ui';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiBlobUrl } from '@/lib/api';
import { useFlag } from '@/lib/flags';

/** Shareable card offered right after logging (story / square). */
export function ShareCard({ entryId, stamps }: { entryId: string; stamps: StampProgress[] }) {
  const enabled = useFlag('passport.share_card');
  const [format, setFormat] = useState<'story' | 'square'>('story');
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) return;
    setUrl(null);
    let revoke: string | null = null;
    void apiBlobUrl(`/me/passport/${entryId}/card?format=${format}`).then((u) => {
      revoke = u;
      setUrl(u);
    });
    return () => {
      if (revoke) URL.revokeObjectURL(revoke);
    };
  }, [entryId, format, enabled]);

  const share = async () => {
    if (!url) return;
    const blob = await (await fetch(url)).blob();
    const file = new File([blob], 'vybe.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] }))
      await navigator.share({ files: [file], title: 'VYBE' }).catch(() => undefined);
    else {
      const a = document.createElement('a');
      a.href = url;
      a.download = 'vybe.png';
      a.click();
    }
  };

  return (
    <div className="space-y-4 animate-rise">
      {stamps.map((s) => (
        <div key={s.slug} className="flex items-center gap-3 rounded-card bg-surface p-4">
          <span className="grid size-14 shrink-0 animate-stamp place-items-center rounded-full bg-accent text-3xl">
            {s.iconUrl}
          </span>
          <div>
            <p className="font-black">مهر تازه: {s.name}</p>
            <p className="text-sm text-text-muted">{s.description}</p>
          </div>
        </div>
      ))}
      {enabled && (
        <>
          <Tabs
            value={format}
            onChange={setFormat}
            items={[
              { value: 'story', label: 'استوری' },
              { value: 'square', label: 'پست' },
            ]}
          />
          <div className="mx-auto w-2/3 overflow-hidden rounded-card">
            {url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={url} alt="کارت اشتراک‌گذاری" className="w-full" />
            ) : (
              <Skeleton className={format === 'story' ? 'aspect-[9/16]' : 'aspect-square'} />
            )}
          </div>
          <Button size="lg" block onClick={share} disabled={!url}>
            بفرست برای رفقا
          </Button>
        </>
      )}
      <Link href="/passport" className="block">
        <Button variant="ghost" block>
          برو به پاسپورت
        </Button>
      </Link>
    </div>
  );
}
