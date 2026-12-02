'use client';
import { Card, faCount } from '@vybe/ui';
import { useApi } from '@/lib/use-api';

interface Overview {
  users: number;
  businesses: Record<string, number>;
  pendingEvents: number;
  experiencesThisWeek: number;
  checkInsThisWeek: number;
  openReports: number;
}

export default function AdminHome() {
  const { data } = useApi<Overview>('/admin/overview');
  if (!data) return null;
  const tiles: Array<[string, number, string?]> = [
    ['تجربه‌های تأییدشده‌ی این هفته (north star)', data.experiencesThisWeek, 'text-success'],
    ['چک‌این‌های این هفته', data.checkInsThisWeek],
    ['کاربرها', data.users],
    ['کسب‌وکار در انتظار تأیید', data.businesses.PENDING ?? 0],
    ['کسب‌وکار فعال', data.businesses.APPROVED ?? 0],
    ['رویداد در انتظار تأیید', data.pendingEvents],
    ['گزارش باز', data.openReports],
  ];
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {tiles.map(([label, n, cls]) => (
        <Card key={label} className="p-4">
          <p className={`text-3xl font-black ${cls ?? ''}`}>{faCount(n)}</p>
          <p className="text-sm text-text-muted">{label}</p>
        </Card>
      ))}
    </div>
  );
}
