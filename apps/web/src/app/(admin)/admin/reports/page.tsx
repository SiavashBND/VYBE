'use client';
import { Button, jWhen } from '@vybe/ui';
import { AdminTable } from '@/components/AdminTable';
import { api } from '@/lib/api';
import { useApi } from '@/lib/use-api';

interface Row {
  id: string;
  targetType: string;
  targetId: string;
  reason: string;
  createdAt: string;
}

export default function AdminReports() {
  const { data, reload } = useApi<Row[]>('/admin/reports?status=OPEN');
  const set = async (id: string, status: string) => {
    await api(`/admin/reports/${id}`, { method: 'PATCH', body: { status } });
    void reload();
  };
  return (
    <AdminTable
      rows={data}
      empty="گزارش بازی نیست 🎉"
      cols={[
        ['نوع', (r) => r.targetType],
        [
          'id',
          (r) => (
            <span dir="ltr" className="font-mono text-xs">
              {r.targetId}
            </span>
          ),
        ],
        ['دلیل', (r) => r.reason],
        ['کِی', (r) => jWhen(r.createdAt)],
        [
          '',
          (r) => (
            <div className="flex gap-1">
              <Button size="sm" onClick={() => set(r.id, 'RESOLVED')}>
                رسیدگی شد
              </Button>
              <Button size="sm" variant="danger" onClick={() => set(r.id, 'DISMISSED')}>
                رد
              </Button>
            </div>
          ),
        ],
      ]}
    />
  );
}
