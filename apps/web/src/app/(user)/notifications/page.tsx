'use client';
import { Button, EmptyState, jWhen, Skeleton } from '@vybe/ui';
import Link from 'next/link';
import { useEffect } from 'react';
import { PageHeader } from '@/components/Header';
import { PushToggle } from '@/components/PushToggle';
import { RequireLogin } from '@/components/RequireLogin';
import { api } from '@/lib/api';
import { useApi } from '@/lib/use-api';

interface Note {
  id: string;
  title: string;
  body: string;
  url: string | null;
  readAt: string | null;
  createdAt: string;
}

function List() {
  const { data, loading } = useApi<{ items: Note[] }>('/me/notifications');
  useEffect(() => {
    if (data?.items.some((n) => !n.readAt)) void api('/me/notifications/read', { method: 'POST' });
  }, [data]);
  if (loading && !data) return <Skeleton className="h-24" />;
  if (!data?.items.length)
    return (
      <EmptyState
        icon="🔔"
        title="خبری نیست… فعلاً!"
        body="یادآوری برنامه‌ها و مهرهای تازه اینجا میان."
        action={
          <Link href="/">
            <Button variant="secondary">یه برنامه بچین</Button>
          </Link>
        }
      />
    );
  return (
    <ul className="space-y-2">
      {data.items.map((n) => (
        <li key={n.id}>
          <Link
            href={n.url ?? '#'}
            className={`block rounded-card p-4 ${n.readAt ? 'bg-surface' : 'bg-surface-raised'}`}
          >
            <p className="font-bold">{n.title}</p>
            <p className="text-sm text-text-muted">{n.body}</p>
            <p className="mt-1 text-xs text-text-muted">{jWhen(n.createdAt)}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function NotificationsPage() {
  return (
    <div>
      <PageHeader title="اعلان‌ها" back="/" />
      <RequireLogin icon="🔔" title="اول وارد شو" body="تا یادآوری‌هات رو اینجا ببینی.">
        <PushToggle />
        <List />
      </RequireLogin>
    </div>
  );
}
