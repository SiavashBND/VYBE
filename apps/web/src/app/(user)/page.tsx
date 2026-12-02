'use client';
import type { CompanionKey, DiscoveryCard } from '@vybe/shared';
import { BUDGET_LABELS, COMPANION_TAGS, NOW_WINDOWS } from '@vybe/shared';
import { Button, Chip, EmptyState, Skeleton } from '@vybe/ui';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { IconBell, IconSearch } from '@/components/icons';
import { CardRow, PlaceCard } from '@/components/PlaceCard';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useCity } from '@/lib/city';
import { useFlag } from '@/lib/flags';
import { useApi } from '@/lib/use-api';

interface Home {
  city: { slug: string; name: string };
  featured: DiscoveryCard[];
  sections: Array<{ id: string; title: string; type: string; items: DiscoveryCard[] }>;
}

function useNear(): string | undefined {
  const [near, setNear] = useState<string>();
  useEffect(() => {
    // Only use location if the user already granted it; never prompt on load.
    void navigator.permissions?.query({ name: 'geolocation' }).then((p) => {
      if (p.state === 'granted') {
        navigator.geolocation.getCurrentPosition((pos) =>
          setNear(`${pos.coords.latitude.toFixed(4)},${pos.coords.longitude.toFixed(4)}`),
        );
      }
    });
  }, []);
  return near;
}

function NowFilter({ city, near }: { city: string; near?: string }) {
  const [minutes, setMinutes] = useState<number>(240);
  const [companion, setCompanion] = useState<CompanionKey | null>(null);
  const [budget, setBudget] = useState<keyof typeof BUDGET_LABELS | null>(null);
  const [results, setResults] = useState<DiscoveryCard[] | null>(null);
  const [loading, setLoading] = useState(false);

  const go = async () => {
    setLoading(true);
    const q = new URLSearchParams({ city, minutes: String(minutes) });
    if (companion) q.set('companion', companion);
    if (budget) q.set('budget', budget);
    if (near) q.set('near', near);
    try {
      setResults(await api<DiscoveryCard[]>(`/discover/now?${q}`));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section aria-labelledby="now-title" className="rounded-card bg-surface p-4">
      <h2 id="now-title" className="text-2xl font-black">
        الان چی کار کنم؟
      </h2>
      <p className="mb-3 text-sm text-text-muted">سه تا سؤال، چندتا پیشنهاد خوب.</p>
      <div className="space-y-3">
        <div
          className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]"
          role="group"
          aria-label="چقدر وقت داری؟"
        >
          {NOW_WINDOWS.map((w) => (
            <Chip
              key={w.minutes}
              active={minutes === w.minutes}
              onClick={() => setMinutes(w.minutes)}
            >
              {w.label}
            </Chip>
          ))}
        </div>
        <div
          className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]"
          role="group"
          aria-label="با کی؟"
        >
          {(Object.keys(COMPANION_TAGS) as CompanionKey[]).map((k) => (
            <Chip
              key={k}
              active={companion === k}
              onClick={() => setCompanion(companion === k ? null : k)}
            >
              {COMPANION_TAGS[k].label}
            </Chip>
          ))}
        </div>
        <div
          className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]"
          role="group"
          aria-label="بودجه"
        >
          {(Object.keys(BUDGET_LABELS) as Array<keyof typeof BUDGET_LABELS>).map((k) => (
            <Chip key={k} active={budget === k} onClick={() => setBudget(budget === k ? null : k)}>
              {BUDGET_LABELS[k]}
            </Chip>
          ))}
        </div>
        <Button size="lg" block loading={loading} onClick={go}>
          پیدا کن
        </Button>
      </div>
      {results && (
        <div className="mt-4 animate-rise">
          {results.length ? (
            <CardRow cards={results} />
          ) : (
            <EmptyState
              icon="🌙"
              title="الان چیزی با این فیلترها باز نیست"
              body="یه کم فیلترها رو شل‌تر کن یا یه نگاه به برنامه‌های این هفته بنداز."
              action={
                <Button variant="secondary" onClick={() => setCompanion(null)}>
                  بدون «با کی» امتحان کن
                </Button>
              }
            />
          )}
        </div>
      )}
    </section>
  );
}

export default function HomePage() {
  const city = useCity();
  const near = useNear();
  const { me } = useAuth();
  const nowEnabled = useFlag('discover.now');
  const { data, loading, error, reload } = useApi<Home>(
    `/discover/home?city=${city}${near ? `&near=${near}` : ''}`,
  );

  return (
    <div className="space-y-6 pt-4">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-sm text-text-muted">
            {me?.name ? `سلام ${me.name}! ` : 'سلام! '}
            {data?.city.name ?? ''}
          </p>
          <h1 className="text-3xl font-black">امشب چی؟</h1>
        </div>
        <div className="flex gap-1">
          <Link
            href="/explore"
            aria-label="جستجو"
            className="flex min-h-touch min-w-touch items-center justify-center rounded-full bg-surface"
          >
            <IconSearch />
          </Link>
          {me && (
            <Link
              href="/notifications"
              aria-label="اعلان‌ها"
              className="flex min-h-touch min-w-touch items-center justify-center rounded-full bg-surface"
            >
              <IconBell />
            </Link>
          )}
        </div>
      </header>

      {nowEnabled && <NowFilter city={city} near={near} />}

      {loading && !data && (
        <div className="space-y-6" aria-busy="true" aria-label="در حال بارگذاری">
          <Skeleton className="h-7 w-48" />
          <div className="flex gap-3 overflow-hidden">
            <Skeleton className="aspect-[4/5] w-[78vw] max-w-[320px] shrink-0" />
            <Skeleton className="aspect-[4/5] w-[78vw] max-w-[320px] shrink-0" />
          </div>
          <Skeleton className="h-7 w-32" />
          <div className="flex gap-3 overflow-hidden">
            <Skeleton className="aspect-[4/5] w-[78vw] max-w-[320px] shrink-0" />
          </div>
        </div>
      )}

      {error && (
        <EmptyState
          icon="📡"
          title="اینترنت قهر کرده؟"
          body="نتونستیم پیشنهادها رو بیاریم."
          action={<Button onClick={reload}>دوباره امتحان کن</Button>}
        />
      )}

      {data && (
        <>
          {data.featured.length > 0 && (
            <section aria-label="ویژه">
              <div className="space-y-3">
                {data.featured.map((c) => (
                  <div key={c.id} className="[&>a]:aspect-[16/10] [&>a]:w-full [&>a]:max-w-none">
                    <PlaceCard card={c} />
                  </div>
                ))}
              </div>
            </section>
          )}
          {data.sections.map((s) => (
            <section key={s.id} aria-labelledby={`s-${s.id}`}>
              <h2 id={`s-${s.id}`} className="mb-3 text-xl font-black">
                {s.title}
              </h2>
              <CardRow cards={s.items} />
            </section>
          ))}
          {data.sections.length === 0 && (
            <EmptyState
              icon="✨"
              title="به‌زودی کلی پیشنهاد اینجاست"
              body="فعلاً از جستجو یه جای خوب پیدا کن."
              action={
                <Link href="/explore" className="font-bold text-accent-from">
                  بریم بگردیم
                </Link>
              }
            />
          )}
        </>
      )}
    </div>
  );
}
