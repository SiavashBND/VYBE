'use client';
import type { DiscoveryCard } from '@vybe/shared';
import { Button, Chip, EmptyState, Skeleton, Tabs } from '@vybe/ui';
import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/Header';
import { IconSearch } from '@/components/icons';
import { PlaceCard } from '@/components/PlaceCard';
import { api } from '@/lib/api';
import { useCity } from '@/lib/city';
import { useApi } from '@/lib/use-api';

interface Category {
  id: string;
  slug: string;
  name: string;
  icon: string | null;
}
interface Area {
  id: string;
  slug: string;
  name: string;
}
type Page = { items: DiscoveryCard[]; nextCursor: string | null };

export default function ExplorePage() {
  const city = useCity();
  const [type, setType] = useState<'places' | 'events'>('places');
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [area, setArea] = useState<string | null>(null);
  const [price, setPrice] = useState<string | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [extra, setExtra] = useState<DiscoveryCard[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const cats = useApi<Category[]>('/categories');
  const areas = useApi<Area[]>(`/cities/${city}/areas`);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  const params = new URLSearchParams({ city, type });
  if (debounced) params.set('q', debounced);
  if (category) params.set('category', category);
  if (area) params.set('area', area);
  if (price && type === 'places') params.set('price', price);
  if (date && type === 'events') params.set('date', date);
  const res = useApi<Page>(`/discover/search?${params}`);
  useEffect(() => {
    setExtra([]);
    setCursor(res.data?.nextCursor ?? null);
  }, [res.data]);

  const more = async () => {
    if (!cursor) return;
    const p = await api<Page>(`/discover/search?${params}&cursor=${cursor}`);
    setExtra((x) => [...x, ...p.items]);
    setCursor(p.nextCursor);
  };

  const items = [...(res.data?.items ?? []), ...extra];
  const clear = () => {
    setQ('');
    setCategory(null);
    setArea(null);
    setPrice(null);
    setDate(null);
  };

  return (
    <div>
      <PageHeader title="بگرد" />
      <label className="flex min-h-[52px] items-center gap-2 rounded-button bg-surface px-4">
        <IconSearch className="text-text-muted" />
        <span className="sr-only">جستجو</span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="کافه، بردگیم، یوگا…"
          className="min-h-touch flex-1 bg-transparent outline-none placeholder:text-text-muted"
          enterKeyHint="search"
        />
      </label>
      <Tabs
        className="mt-3"
        value={type}
        onChange={setType}
        items={[
          { value: 'places', label: 'جاها' },
          { value: 'events', label: 'رویدادها' },
        ]}
      />
      <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {cats.data?.map((c) => (
          <Chip
            key={c.slug}
            active={category === c.slug}
            onClick={() => setCategory(category === c.slug ? null : c.slug)}
          >
            <span aria-hidden>{c.icon}</span> {c.name}
          </Chip>
        ))}
      </div>
      <div className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {type === 'places'
          ? (['LOW', 'MID', 'HIGH'] as const).map((p, i) => (
              <Chip key={p} active={price === p} onClick={() => setPrice(price === p ? null : p)}>
                {['اقتصادی', 'متوسط', 'لاکچری'][i]}
              </Chip>
            ))
          : (['today', 'tomorrow', 'weekend'] as const).map((d, i) => (
              <Chip key={d} active={date === d} onClick={() => setDate(date === d ? null : d)}>
                {['امروز', 'فردا', 'آخر هفته'][i]}
              </Chip>
            ))}
        {areas.data?.map((a) => (
          <Chip
            key={a.slug}
            active={area === a.slug}
            onClick={() => setArea(area === a.slug ? null : a.slug)}
          >
            {a.name}
          </Chip>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {res.loading &&
          !res.data &&
          Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="aspect-square" />)}
        {items.map((c) => (
          <PlaceCard key={`${c.id}-${c.featured}`} card={c} size="sm" />
        ))}
      </div>
      {res.data && items.length === 0 && (
        <EmptyState
          icon="🔍"
          title="چیزی پیدا نکردیم"
          body="فیلترها رو کم کن یا یه کلمه‌ی دیگه امتحان کن."
          action={
            <Button variant="secondary" onClick={clear}>
              پاک کردن فیلترها
            </Button>
          }
        />
      )}
      {cursor && (
        <Button variant="secondary" block className="mt-4" onClick={more}>
          بیشتر نشونم بده
        </Button>
      )}
    </div>
  );
}
