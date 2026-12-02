'use client';
import { Button, EmptyState, faCount, jWhen, Skeleton, toman } from '@vybe/ui';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { AddToPlan } from '@/components/AddToPlan';
import { Cover } from '@/components/Cover';
import { PageHeader } from '@/components/Header';
import { IconClock, IconPhone, IconPin } from '@/components/icons';
import { ReportButton } from '@/components/ReportButton';
import { SaveButton } from '@/components/SaveButton';
import { TrackedLink } from '@/components/Tracked';
import { useApi } from '@/lib/use-api';

interface Place {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  coverUrl: string | null;
  address: string | null;
  phone: string | null;
  instagram: string | null;
  website: string | null;
  bookingUrl: string | null;
  lat: number | null;
  lng: number | null;
  priceLevel: 'LOW' | 'MID' | 'HIGH' | null;
  openingHours: Record<string, Array<[string, string]>> | null;
  category: { name: string; icon: string | null };
  area: { name: string } | null;
  gallery: Array<{ id: string; url: string; blurhash: string | null }>;
  services: Array<{
    id: string;
    title: string;
    description: string | null;
    priceFrom: number | null;
    priceTo: number | null;
    bookingUrl: string | null;
  }>;
  upcomingEvents: Array<{ id: string; title: string; startsAt: string; priceFrom: number | null }>;
  weeklyVisitors: number;
  openForMin: number | null;
}

const DAYS: Array<[string, string]> = [
  ['sat', 'شنبه'],
  ['sun', 'یکشنبه'],
  ['mon', 'دوشنبه'],
  ['tue', 'سه‌شنبه'],
  ['wed', 'چهارشنبه'],
  ['thu', 'پنجشنبه'],
  ['fri', 'جمعه'],
];
const fa = (s: string) => s.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d);

export default function PlacePage() {
  const { slug } = useParams<{ slug: string }>();
  const {
    data: p,
    loading,
    error,
  } = useApi<Place>(`/businesses/${encodeURIComponent(decodeURIComponent(slug))}`);
  const [planOpen, setPlanOpen] = useState(false);

  if (loading && !p) {
    return (
      <div className="-mx-4">
        <Skeleton className="aspect-[4/3] rounded-none" />
        <div className="space-y-3 p-4">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-24" />
        </div>
      </div>
    );
  }
  if (error || !p) {
    return (
      <EmptyState
        icon="🧭"
        title="این‌جا رو پیدا نکردیم"
        body="شاید آدرسش عوض شده."
        action={
          <Link href="/explore" className="font-bold text-accent-from">
            یه جای دیگه پیدا کن
          </Link>
        }
      />
    );
  }

  return (
    <article className="pb-24">
      <div className="relative -mx-4 aspect-[4/3] overflow-hidden">
        <Cover src={p.coverUrl} seed={p.id} icon={p.category.icon} alt={p.name} priority />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-transparent to-black/30" />
        <div className="absolute inset-x-4 top-0">
          <PageHeader
            back
            action={
              <SaveButton
                target={{ targetType: 'BUSINESS', targetId: p.id }}
                className="bg-black/40 text-white"
              />
            }
          />
        </div>
      </div>
      <header className="-mt-10 relative space-y-1">
        <p className="text-sm text-text-muted">
          {p.category.icon} {p.category.name}
          {p.area ? ` · ${p.area.name}` : ''}
        </p>
        <h1 className="text-3xl font-black">{p.name}</h1>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
          {p.openForMin != null && (
            <span className={p.openForMin > 0 ? 'text-success' : 'text-text-muted'}>
              <IconClock className="me-1 inline size-4" />
              {p.openForMin > 0
                ? `الان بازه · تا ${fa(String(Math.floor(p.openForMin / 60)))} ساعت دیگه`
                : 'الان بسته‌ست'}
            </span>
          )}
          {p.weeklyVisitors > 0 && (
            <span className="text-text-muted">{faCount(p.weeklyVisitors)} نفر این هفته رفتن</span>
          )}
        </div>
      </header>

      {p.description && <p className="mt-4 leading-8 text-text-muted">{p.description}</p>}

      {p.gallery.length > 0 && (
        <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
          {p.gallery.map((m) => (
            <div key={m.id} className="aspect-square w-40 shrink-0 overflow-hidden rounded-card">
              <Cover src={m.url} seed={m.id} alt="" sizes="160px" />
            </div>
          ))}
        </div>
      )}

      {p.services.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 text-lg font-black">چی داره؟</h2>
          <ul className="divide-y divide-border rounded-card bg-surface">
            {p.services.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-bold">{s.title}</p>
                  {s.priceFrom != null && (
                    <p className="text-sm text-text-muted">
                      {toman(s.priceFrom)}
                      {s.priceTo ? ` تا ${toman(s.priceTo)}` : ''}
                    </p>
                  )}
                </div>
                {(s.bookingUrl ?? p.bookingUrl) && (
                  <TrackedLink
                    href={(s.bookingUrl ?? p.bookingUrl)!}
                    type="CLICK_BOOKING"
                    businessId={p.id}
                    target={`service:${s.id}`}
                    className="bg-surface-raised text-sm"
                  >
                    رزرو
                  </TrackedLink>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {p.upcomingEvents.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 text-lg font-black">برنامه‌های پیش رو</h2>
          <ul className="space-y-2">
            {p.upcomingEvents.map((e) => (
              <li key={e.id}>
                <Link
                  href={`/event/${e.id}`}
                  className="flex min-h-touch items-center justify-between rounded-card bg-surface p-4"
                >
                  <span className="font-bold">{e.title}</span>
                  <span className="text-sm text-text-muted">{jWhen(e.startsAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {p.openingHours && (
        <section className="mt-6">
          <h2 className="mb-2 text-lg font-black">ساعت کاری</h2>
          <dl className="grid grid-cols-2 gap-y-1 rounded-card bg-surface p-4 text-sm">
            {DAYS.map(([k, label]) => (
              <div key={k} className="contents">
                <dt className="text-text-muted">{label}</dt>
                <dd>
                  {p.openingHours?.[k]?.length
                    ? p.openingHours[k]!.map(([a, b]) => fa(`${a}–${b}`)).join('، ')
                    : 'تعطیل'}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {(p.address || p.lat) && (
        <section className="mt-6">
          <h2 className="mb-2 text-lg font-black">کجاست؟</h2>
          <div className="flex items-center justify-between gap-3 rounded-card bg-surface p-4">
            <p className="text-sm text-text-muted">
              <IconPin className="me-1 inline size-4" />
              {p.address}
            </p>
            {p.lat != null && p.lng != null && (
              <a
                className="min-h-touch shrink-0 content-center text-sm font-bold underline"
                href={`https://neshan.org/maps/@${p.lat},${p.lng},16z`}
                target="_blank"
                rel="noopener noreferrer"
              >
                مسیریابی
              </a>
            )}
          </div>
        </section>
      )}

      <div className="mt-6 flex justify-center">
        <ReportButton targetType="business" targetId={p.id} />
      </div>

      {/* Thumb-zone actions */}
      <div className="fixed inset-x-0 bottom-[64px] z-30 border-t border-border bg-bg/95 p-3 backdrop-blur">
        <div className="mx-auto flex max-w-lg gap-2">
          {p.phone && (
            <TrackedLink
              href={`tel:${p.phone}`}
              type="CLICK_CONTACT"
              businessId={p.id}
              target="phone"
              className="bg-surface-raised"
            >
              <IconPhone className="size-5" />
              <span className="sr-only">تماس</span>
            </TrackedLink>
          )}
          <Button variant="secondary" className="flex-1" onClick={() => setPlanOpen(true)}>
            بذار تو برنامه
          </Button>
          {p.bookingUrl && (
            <TrackedLink
              href={p.bookingUrl}
              type="CLICK_BOOKING"
              businessId={p.id}
              target="booking"
              className="flex-1 bg-accent text-accent-on"
            >
              رزرو
            </TrackedLink>
          )}
        </div>
      </div>
      <AddToPlan
        open={planOpen}
        onClose={() => setPlanOpen(false)}
        target={{ targetType: 'BUSINESS', targetId: p.id }}
        title={p.name}
      />
    </article>
  );
}
