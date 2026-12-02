'use client';
import { useToast } from '@vybe/ui';
import { AdminTable } from '@/components/AdminTable';
import { api } from '@/lib/api';
import { useApi } from '@/lib/use-api';

interface Row {
  id: string;
  slug: string;
  name: string;
  description: string;
  iconUrl: string;
  rule: unknown;
}

export default function AdminStamps() {
  const toast = useToast();
  const { data, reload } = useApi<Row[]>('/admin/stamps');
  return (
    <AdminTable
      rows={data}
      cols={[
        ['', (r) => <span className="text-2xl">{r.iconUrl}</span>],
        ['اسم', (r) => <b>{r.name}</b>],
        ['توضیح', (r) => r.description],
        [
          'قانون',
          (r) => (
            <input
              dir="ltr"
              defaultValue={JSON.stringify(r.rule)}
              aria-label="قانون"
              className="min-h-touch w-72 rounded-button bg-surface-raised px-2 font-mono text-xs"
              onBlur={async (e) => {
                try {
                  const rule = JSON.parse(e.target.value) as object;
                  await api(`/admin/stamps/${r.id}`, { method: 'PATCH', body: { rule } });
                  toast('ذخیره شد', { tone: 'success' });
                  void reload();
                } catch {
                  toast('JSON نامعتبره');
                }
              }}
            />
          ),
        ],
      ]}
    />
  );
}
