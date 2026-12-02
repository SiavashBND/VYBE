'use client';
import type { DiscoveryCard } from '@vybe/shared';
import { Button, Card, Chip, useToast } from '@vybe/ui';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/use-api';

interface Section {
  id: string;
  cityId: string;
  title: string;
  type: string;
  order: number;
  active: boolean;
  items: Array<{ targetType: string; targetId: string }>;
}
interface City {
  id: string;
  slug: string;
  name: string;
}
const TYPES: Record<string, string> = {
  curated_list: 'انتخاب دستی',
  this_week: 'این هفته (خودکار)',
  near_me: 'نزدیکت (خودکار)',
  trending: 'داغ (خودکار)',
};

export default function AdminHomeSections() {
  const toast = useToast();
  const cities = useApi<City[]>('/admin/cities');
  const city = cities.data?.find((c) => c.slug === 'tehran') ?? cities.data?.[0];
  const { data, reload } = useApi<Section[]>(
    city ? `/admin/home-sections?cityId=${city.id}` : null,
  );
  const [q, setQ] = useState('');
  const search = useApi<{ items: DiscoveryCard[] }>(
    q.length > 1 && city
      ? `/discover/search?city=${city.slug}&q=${encodeURIComponent(q)}&limit=5`
      : null,
  );
  const [title, setTitle] = useState('');
  const [type, setType] = useState('curated_list');

  const patch = async (id: string, body: Partial<Section>) => {
    await api(`/admin/home-sections/${id}`, { method: 'PATCH', body });
    void reload();
  };
  return (
    <div className="space-y-4">
      <p className="text-sm text-text-muted">
        هر بخش حداکثر ۷ آیتم نشون می‌ده (کمتر انتخاب = بهتر).
      </p>
      {data?.map((s) => (
        <Card key={s.id} className="space-y-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-black">{s.title}</p>
              <p className="text-xs text-text-muted">
                {TYPES[s.type]} · ترتیب {s.order}
              </p>
            </div>
            <div className="flex gap-1">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => patch(s.id, { order: s.order - 1 })}
                aria-label="بالاتر"
              >
                ↑
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => patch(s.id, { order: s.order + 1 })}
                aria-label="پایین‌تر"
              >
                ↓
              </Button>
              <Button
                size="sm"
                variant={s.active ? 'secondary' : 'primary'}
                onClick={() => patch(s.id, { active: !s.active })}
              >
                {s.active ? 'غیرفعال کن' : 'فعال کن'}
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={async () => {
                  await api(`/admin/home-sections/${s.id}`, { method: 'DELETE' });
                  void reload();
                }}
              >
                حذف
              </Button>
            </div>
          </div>
          {s.type === 'curated_list' && (
            <div className="space-y-2">
              <p className="text-sm">{s.items.length} آیتم</p>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="جستجوی جا برای افزودن…"
                className="min-h-touch w-full rounded-button bg-surface-raised px-3"
              />
              <div className="flex flex-wrap gap-2">
                {search.data?.items
                  .filter((c) => !c.featured)
                  .map((c) => (
                    <Chip
                      key={c.id}
                      onClick={() => {
                        void patch(s.id, {
                          items: [...s.items, { targetType: 'BUSINESS', targetId: c.id }].slice(
                            0,
                            7,
                          ),
                        });
                        toast('اضافه شد');
                      }}
                    >
                      + {c.title}
                    </Chip>
                  ))}
              </div>
              {s.items.length > 0 && (
                <Button size="sm" variant="danger" onClick={() => patch(s.id, { items: [] })}>
                  خالی کن
                </Button>
              )}
            </div>
          )}
        </Card>
      ))}
      <Card className="space-y-2 p-4">
        <p className="font-bold">بخش جدید</p>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="عنوان (مثلاً برانچ آخر هفته)"
          className="min-h-touch w-full rounded-button bg-surface-raised px-3"
        />
        <div className="flex flex-wrap gap-2">
          {Object.entries(TYPES).map(([k, v]) => (
            <Chip key={k} active={type === k} onClick={() => setType(k)}>
              {v}
            </Chip>
          ))}
        </div>
        <Button
          disabled={!title || !city}
          onClick={async () => {
            await api('/admin/home-sections', {
              method: 'POST',
              body: { cityId: city!.id, title, type, order: (data?.length ?? 0) + 1, items: [] },
            });
            setTitle('');
            void reload();
          }}
        >
          اضافه کن
        </Button>
      </Card>
    </div>
  );
}
