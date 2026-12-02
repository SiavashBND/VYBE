'use client';
import { Button, Card } from '@vybe/ui';
import { useState } from 'react';
import { AdminTable } from '@/components/AdminTable';
import { api } from '@/lib/api';
import { useApi } from '@/lib/use-api';

interface Cat {
  id: string;
  slug: string;
  name: string;
  icon: string | null;
  enabled: boolean;
  order: number;
}
interface City {
  id: string;
  slug: string;
  name: string;
  enabled: boolean;
}
interface Interest {
  id: string;
  slug: string;
  name: string;
}

export default function AdminCatalog() {
  const cats = useApi<Cat[]>('/admin/categories');
  const cities = useApi<City[]>('/admin/cities');
  const interests = useApi<Interest[]>('/interests');
  const [slug, setSlug] = useState('');
  const [name, setName] = useState('');
  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h2 className="font-black">دسته‌ها</h2>
        <AdminTable
          rows={cats.data}
          cols={[
            ['', (c) => c.icon],
            ['اسم', (c) => c.name],
            ['slug', (c) => <span dir="ltr">{c.slug}</span>],
            [
              '',
              (c) => (
                <Button
                  size="sm"
                  variant={c.enabled ? 'secondary' : 'primary'}
                  onClick={async () => {
                    await api(`/admin/categories/${c.id}`, {
                      method: 'PATCH',
                      body: { enabled: !c.enabled },
                    });
                    void cats.reload();
                  }}
                >
                  {c.enabled ? 'غیرفعال کن' : 'فعال کن'}
                </Button>
              ),
            ],
          ]}
        />
      </section>
      <section className="space-y-2">
        <h2 className="font-black">شهرها</h2>
        <AdminTable
          rows={cities.data}
          cols={[
            ['اسم', (c) => c.name],
            ['slug', (c) => <span dir="ltr">{c.slug}</span>],
            [
              '',
              (c) => (
                <Button
                  size="sm"
                  variant={c.enabled ? 'secondary' : 'primary'}
                  onClick={async () => {
                    await api(`/admin/cities/${c.id}`, {
                      method: 'PATCH',
                      body: { enabled: !c.enabled },
                    });
                    void cities.reload();
                  }}
                >
                  {c.enabled ? 'غیرفعال کن' : 'فعال کن'}
                </Button>
              ),
            ],
          ]}
        />
      </section>
      <section className="space-y-2">
        <h2 className="font-black">علاقه‌مندی‌ها</h2>
        <p className="text-sm text-text-muted">{interests.data?.map((i) => i.name).join('، ')}</p>
        <Card className="flex flex-wrap gap-2 p-3">
          <input
            dir="ltr"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="slug"
            className="min-h-touch w-32 rounded-button bg-surface-raised px-2"
          />
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="اسم"
            className="min-h-touch flex-1 rounded-button bg-surface-raised px-2"
          />
          <Button
            disabled={!slug || !name}
            onClick={async () => {
              await api('/admin/interests', { method: 'POST', body: { slug, name } });
              setSlug('');
              setName('');
              void interests.reload();
            }}
          >
            افزودن
          </Button>
        </Card>
      </section>
    </div>
  );
}
