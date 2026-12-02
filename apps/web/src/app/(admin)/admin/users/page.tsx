'use client';
import { Button, jDate } from '@vybe/ui';
import { useState } from 'react';
import { AdminTable } from '@/components/AdminTable';
import { api } from '@/lib/api';
import { useApi } from '@/lib/use-api';

interface Row {
  id: string;
  phone: string;
  name: string | null;
  username: string | null;
  role: string;
  createdAt: string;
  deletedAt: string | null;
}

export default function AdminUsers() {
  const [q, setQ] = useState('');
  const { data, reload } = useApi<{ items: Row[]; total: number }>(
    `/admin/users?q=${encodeURIComponent(q)}`,
  );
  const patch = async (id: string, body: object) => {
    await api(`/admin/users/${id}`, { method: 'PATCH', body });
    void reload();
  };
  return (
    <div className="space-y-3">
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="جستجو با شماره/اسم"
        className="min-h-touch w-full rounded-button bg-surface px-3"
      />
      <AdminTable
        rows={data?.items}
        cols={[
          ['شماره', (r) => <span dir="ltr">{r.phone}</span>],
          ['اسم', (r) => r.name ?? '—'],
          [
            'نقش',
            (r) => (
              <select
                value={r.role}
                onChange={(e) => patch(r.id, { role: e.target.value })}
                className="min-h-touch rounded-button bg-surface-raised px-2"
                aria-label="نقش"
              >
                {['USER', 'BUSINESS_OWNER', 'ADMIN'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            ),
          ],
          ['عضویت', (r) => jDate(r.createdAt)],
          [
            '',
            (r) => (
              <Button
                size="sm"
                variant="danger"
                onClick={() => patch(r.id, { disabled: !r.deletedAt })}
              >
                {r.deletedAt ? 'فعال کن' : 'غیرفعال کن'}
              </Button>
            ),
          ],
        ]}
      />
    </div>
  );
}
