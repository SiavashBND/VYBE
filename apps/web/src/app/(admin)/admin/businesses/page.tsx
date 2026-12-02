'use client';
import { Button, Tabs } from '@vybe/ui';
import { useState } from 'react';
import { AdminTable } from '@/components/AdminTable';
import { api } from '@/lib/api';
import { useApi } from '@/lib/use-api';

interface Row {
  id: string;
  name: string;
  slug: string;
  status: string;
  isFoundingPartner: boolean;
  owner: { phone: string; name: string | null };
  category: { name: string };
  city: { name: string };
}

export default function AdminBusinesses() {
  const [status, setStatus] = useState<'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED'>(
    'PENDING',
  );
  const { data, reload } = useApi<Row[]>(`/admin/businesses?status=${status}`);
  const set = async (id: string, s: string, foundingPartner?: boolean) => {
    await api(`/admin/businesses/${id}/status`, {
      method: 'POST',
      body: { status: s, foundingPartner },
    });
    void reload();
  };
  return (
    <div className="space-y-3">
      <Tabs
        value={status}
        onChange={setStatus}
        items={[
          { value: 'PENDING', label: 'در انتظار' },
          { value: 'APPROVED', label: 'فعال' },
          { value: 'REJECTED', label: 'رد شده' },
          { value: 'SUSPENDED', label: 'معلق' },
        ]}
      />
      <AdminTable
        rows={data}
        empty="صف خالیه 🎉"
        cols={[
          [
            'اسم',
            (r) => (
              <a className="font-bold underline" href={`/place/${encodeURIComponent(r.slug)}`}>
                {r.name}
              </a>
            ),
          ],
          ['دسته', (r) => r.category.name],
          ['شهر', (r) => r.city.name],
          ['صاحب', (r) => <span dir="ltr">{r.owner.phone}</span>],
          [
            '',
            (r) => (
              <div className="flex flex-wrap gap-1">
                {r.status !== 'APPROVED' && (
                  <Button size="sm" onClick={() => set(r.id, 'APPROVED')}>
                    تأیید
                  </Button>
                )}
                {r.status !== 'APPROVED' && (
                  <Button size="sm" variant="secondary" onClick={() => set(r.id, 'APPROVED', true)}>
                    تأیید + شریک مؤسس
                  </Button>
                )}
                {r.status === 'PENDING' && (
                  <Button size="sm" variant="danger" onClick={() => set(r.id, 'REJECTED')}>
                    رد
                  </Button>
                )}
                {r.status === 'APPROVED' && (
                  <Button size="sm" variant="danger" onClick={() => set(r.id, 'SUSPENDED')}>
                    تعلیق
                  </Button>
                )}
              </div>
            ),
          ],
        ]}
      />
    </div>
  );
}
