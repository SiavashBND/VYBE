'use client';
import { Button, EmptyState, faCount, jFullDate, jTime, jWeekday, Skeleton, toman } from '@vybe/ui';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { AddToPlan } from '@/components/AddToPlan';
import { Cover } from '@/components/Cover';
import { PageHeader } from '@/components/Header';
import { SaveButton } from '@/components/SaveButton';
import { TrackedLink } from '@/components/Tracked';
import { useApi } from '@/lib/use-api';

interface Ev {
  id: string;
  title: string;
  description: string | null;
  coverUrl: string | null;
  startsAt: string;
  endsAt: string | null;
  venueName: string | null;
  priceFrom: number | null;
  capacity: number | null;
  ticketUrl: string | null;
  lat: number | null;
  lng: number | null;
  category: { name: string; icon: string | null };
  area: { name: string } | null;
  business: { id: string; slug: string; name: string } | null;
}

export default function EventPage() {
  const { id } = useParams<{ id: string }>();
  const { data: e, loading, error } = useApi<Ev>(`/events/${id}`);
  const [planOpen, setPlanOpen] = useState(false);
  if (loading && !e) return <Skeleton className="mt-4 aspect-[4/3]" />;
  if (error || !e)
    return (
      <EmptyState
        icon="🎟️"
        title="این رویداد دیگه نیست"
        body="شاید تموم شده یا لغو شده."
        action={
          <Link href="/explore" className="font-bold text-accent-from">
            رویدادهای دیگه
          </Link>
        }
      />
    );

  return (
    <article className="pb-24">
      <div className="relative -mx-4 aspect-[4/3] overflow-hidden">
        <Cover src={e.coverUrl} seed={e.id} icon={e.category.icon} alt={e.title} priority />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-transparent to-black/30" />
        <div className="absolute inset-x-4 top-0">
          <PageHeader
            back
            action={
              <SaveButton
                target={{ targetType: 'EVENT', targetId: e.id }}
                className="bg-black/40 text-white"
              />
            }
          />
        </div>
      </div>
      <header className="relative -mt-10 space-y-1">
        <p className="text-sm text-text-muted">
          {e.category.icon} {e.category.name}
        </p>
        <h1 className="text-3xl font-black">{e.title}</h1>
      </header>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-card bg-surface p-4">
        <dt className="text-text-muted">کِی</dt>
        <dd className="font-bold">
          {jWeekday(e.startsAt)} {jFullDate(e.startsAt)} · ساعت {jTime(e.startsAt)}
        </dd>
        <dt className="text-text-muted">کجا</dt>
        <dd>
          {e.business ? (
            <Link
              href={`/place/${encodeURIComponent(e.business.slug)}`}
              className="font-bold underline"
            >
              {e.venueName ?? e.business.name}
            </Link>
          ) : (
            e.venueName
          )}
          {e.area ? ` · ${e.area.name}` : ''}
        </dd>
        <dt className="text-text-muted">قیمت</dt>
        <dd>{e.priceFrom != null ? toman(e.priceFrom) : 'از برگزارکننده بپرس'}</dd>
        {e.capacity != null && (
          <>
            <dt className="text-text-muted">ظرفیت</dt>
            <dd>{faCount(e.capacity)} نفر</dd>
          </>
        )}
      </dl>
      {e.description && <p className="mt-4 leading-8 text-text-muted">{e.description}</p>}

      <div className="fixed inset-x-0 bottom-[64px] z-30 border-t border-border bg-bg/95 p-3 backdrop-blur">
        <div className="mx-auto flex max-w-lg gap-2">
          <Button variant="secondary" className="flex-1" onClick={() => setPlanOpen(true)}>
            بذار تو تقویم
          </Button>
          {e.ticketUrl && (
            <TrackedLink
              href={e.ticketUrl}
              type="CLICK_BOOKING"
              eventId={e.id}
              businessId={e.business?.id}
              target="ticket"
              className="flex-1 bg-accent text-accent-on"
            >
              بلیت
            </TrackedLink>
          )}
        </div>
      </div>
      <AddToPlan
        open={planOpen}
        onClose={() => setPlanOpen(false)}
        target={{ targetType: 'EVENT', targetId: e.id }}
        title={e.title}
        fixedStart={e.startsAt}
      />
    </article>
  );
}
