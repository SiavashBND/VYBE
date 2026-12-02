'use client';
import type { DiscoveryCard } from '@vybe/shared';
import { cx, faCount, jWhen, km, toman } from '@vybe/ui';
import Link from 'next/link';
import { Cover } from './Cover';
import { SaveButton } from './SaveButton';

const PRICE = { LOW: 'اقتصادی', MID: 'متوسط', HIGH: 'لاکچری' } as const;

/** Full-bleed image card with minimal text: name, distance, time, price. */
export function PlaceCard({ card, size = 'lg' }: { card: DiscoveryCard; size?: 'lg' | 'sm' }) {
  const href =
    card.type === 'business'
      ? `/place/${encodeURIComponent(card.slug ?? '')}`
      : `/event/${card.id}`;
  const meta = [
    card.distanceKm != null ? km(card.distanceKm) : card.area,
    card.type === 'event' && card.startsAt ? jWhen(card.startsAt) : null,
    card.type === 'business' && card.openForMin != null
      ? card.openForMin > 0
        ? 'الان بازه'
        : 'بسته‌ست'
      : null,
    card.type === 'event' ? toman(card.priceFrom) : card.priceLevel ? PRICE[card.priceLevel] : null,
  ].filter(Boolean);
  return (
    <Link
      href={href}
      className={cx(
        'group relative block shrink-0 overflow-hidden rounded-card bg-surface',
        size === 'lg' ? 'aspect-[4/5] w-[78vw] max-w-[320px]' : 'aspect-square w-full',
      )}
    >
      <Cover
        src={card.coverUrl}
        seed={card.id}
        icon={card.category.icon}
        alt={card.title}
        className="transition-transform duration-slow group-active:scale-[1.02]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
      {card.featured && (
        <span className="absolute start-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-bold text-white backdrop-blur">
          ویژه
        </span>
      )}
      <SaveButton
        target={{ targetType: card.type === 'business' ? 'BUSINESS' : 'EVENT', targetId: card.id }}
        className="absolute end-2 top-2 bg-black/40 text-white backdrop-blur"
      />
      <div className="absolute inset-x-0 bottom-0 p-4 text-white">
        {card.weeklyVisitors > 0 && (
          <p className="mb-1 text-xs text-white/80">
            {faCount(card.weeklyVisitors)} نفر این هفته رفتن
          </p>
        )}
        <h3 className={cx('font-black leading-tight', size === 'lg' ? 'text-2xl' : 'text-lg')}>
          {card.title}
        </h3>
        <p className="mt-1 line-clamp-1 text-sm text-white/80">{meta.join(' · ')}</p>
      </div>
    </Link>
  );
}

export function CardRow({ cards }: { cards: DiscoveryCard[] }) {
  return (
    <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
      {cards.map((c) => (
        <div key={`${c.type}-${c.id}-${c.featured}`} className="snap-start">
          <PlaceCard card={c} />
        </div>
      ))}
    </div>
  );
}
