'use client';
import { Button, jWhen, Tabs } from '@vybe/ui';
import { useState } from 'react';
import { AdminTable } from '@/components/AdminTable';
import { api } from '@/lib/api';
import { useApi } from '@/lib/use-api';

interface Row {
  id: string;
  title: string;
  startsAt: string;
  status: string;
  business: { name: string } | null;
  category: { name: string };
}

export default function AdminEvents() {
  const [status, setStatus] = useState<'PENDING' | 'PUBLISHED' | 'DRAFT' | 'CANCELLED'>('PENDING');
  const { data, reload } = useApi<Row[]>(`/admin/events?status=${status}`);
  const set = async (id: string, s: string) => {
    await api(`/admin/events/${id}/status`, { method: 'POST', body: { status: s } });
    void reload();
  };
  return (
    <div className="space-y-3">
      <Tabs
        value={status}
        onChange={setStatus}
        items={[
          { value: 'PENDING', label: 'در انتظار' },
          { value: 'PUBLISHED', label: 'منتشر' },
          { value: 'DRAFT', label: 'رد/پیش‌نویس' },
          { value: 'CANCELLED', label: 'لغو' },
        ]}
      />
      <AdminTable
        rows={data}
        empty="صف خالیه 🎉"
        cols={[
          ['عنوان', (r) => <b>{r.title}</b>],
          ['برگزارکننده', (r) => r.business?.name ?? 'VYBE'],
          ['زمان', (r) => jWhen(r.startsAt)],
          [
            '',
            (r) => (
              <div className="flex gap-1">
                {r.status !== 'PUBLISHED' && (
                  <Button size="sm" onClick={() => set(r.id, 'PUBLISHED')}>
                    انتشار
                  </Button>
                )}
                {r.status === 'PENDING' && (
                  <Button size="sm" variant="danger" onClick={() => set(r.id, 'DRAFT')}>
                    رد
                  </Button>
                )}
                {r.status === 'PUBLISHED' && (
                  <Button size="sm" variant="danger" onClick={() => set(r.id, 'CANCELLED')}>
                    لغو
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
