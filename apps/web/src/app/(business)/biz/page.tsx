'use client';
import { Button, Card, Chip, useToast } from '@vybe/ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/use-api';

interface Biz {
  id: string;
  name: string;
  slug: string;
  status: string;
  category: { name: string; icon: string | null };
}
interface Opt {
  id: string;
  slug: string;
  name: string;
  icon?: string | null;
}

const STATUS: Record<string, string> = {
  PENDING: '⏳ در انتظار تأیید',
  APPROVED: '✅ فعال',
  REJECTED: '❌ رد شده',
  SUSPENDED: '⛔ معلق',
};

function CreateBusiness({ onCreated }: { onCreated: (id: string) => void }) {
  const cats = useApi<Opt[]>('/categories');
  const cities = useApi<Opt[]>('/cities');
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [cityId, setCityId] = useState<string | null>(null);
  const areas = useApi<Opt[]>(
    cityId ? `/cities/${cities.data?.find((c) => c.id === cityId)?.slug}/areas` : null,
  );
  const [areaId, setAreaId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  return (
    <Card className="space-y-4 p-4">
      <h2 className="text-xl font-black">صفحه‌ی کسب‌وکارت رو بساز (رایگان)</h2>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="اسم کسب‌وکار"
        className="min-h-[52px] w-full rounded-button bg-surface-raised px-4 outline-none"
      />
      <div className="flex flex-wrap gap-2">
        {cats.data?.map((c) => (
          <Chip key={c.id} active={categoryId === c.id} onClick={() => setCategoryId(c.id)}>
            {c.icon} {c.name}
          </Chip>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {cities.data?.map((c) => (
          <Chip key={c.id} active={cityId === c.id} onClick={() => setCityId(c.id)}>
            {c.name}
          </Chip>
        ))}
      </div>
      {areas.data && (
        <div className="flex flex-wrap gap-2">
          {areas.data.map((a) => (
            <Chip key={a.id} active={areaId === a.id} onClick={() => setAreaId(a.id)}>
              {a.name}
            </Chip>
          ))}
        </div>
      )}
      <Button
        size="lg"
        block
        loading={busy}
        disabled={!name || !categoryId || !cityId}
        onClick={async () => {
          setBusy(true);
          try {
            const b = await api<{ id: string }>('/biz', {
              method: 'POST',
              body: { name, categoryId, cityId, areaId: areaId ?? undefined },
            });
            onCreated(b.id);
          } catch {
            toast('ساخته نشد، دوباره امتحان کن');
          } finally {
            setBusy(false);
          }
        }}
      >
        بساز
      </Button>
      <p className="text-xs text-text-muted">بعد از ساخت، تیم VYBE صفحه رو بررسی و تأیید می‌کنه.</p>
    </Card>
  );
}

export default function BizHome() {
  const router = useRouter();
  const { data, loading } = useApi<Biz[]>('/biz');
  if (loading && !data) return null;
  return (
    <div className="space-y-4">
      {data?.map((b) => (
        <Link
          key={b.id}
          href={`/biz/${b.id}`}
          className="flex items-center justify-between rounded-card bg-surface p-4"
        >
          <div>
            <p className="text-lg font-black">
              {b.category.icon} {b.name}
            </p>
            <p className="text-sm text-text-muted">{STATUS[b.status]}</p>
          </div>
          <span aria-hidden>←</span>
        </Link>
      ))}
      <CreateBusiness onCreated={(id) => router.push(`/biz/${id}`)} />
    </div>
  );
}
