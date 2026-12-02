'use client';
import { cx, EmptyState, Skeleton } from '@vybe/ui';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { useAuth } from '@/lib/auth';

const NAV = [
  ['/admin', 'خلاصه'],
  ['/admin/businesses', 'کسب‌وکارها'],
  ['/admin/events', 'رویدادها'],
  ['/admin/home', 'صفحه‌ی اول'],
  ['/admin/flags', 'فیچر فلگ'],
  ['/admin/catalog', 'دسته/شهر'],
  ['/admin/plans', 'پلن‌ها'],
  ['/admin/campaigns', 'کمپین‌ها'],
  ['/admin/reports', 'گزارش‌ها'],
  ['/admin/users', 'کاربرها'],
  ['/admin/stamps', 'مهرها'],
] as const;

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { me, ready } = useAuth();
  const path = usePathname();
  if (!ready) return <Skeleton className="m-4 h-48" />;
  if (me?.role !== 'ADMIN')
    return (
      <EmptyState
        icon="🔒"
        title="دسترسی نداری"
        action={<Link href="/login?next=/admin">ورود</Link>}
      />
    );
  return (
    <div className="mx-auto min-h-dvh max-w-6xl px-4 pb-16">
      <header className="flex min-h-[56px] items-center justify-between">
        <h1 className="text-xl font-black">VYBE · مدیریت</h1>
        <Link href="/" className="text-sm text-text-muted">
          اپ
        </Link>
      </header>
      <nav className="-mx-4 mb-4 flex gap-1 overflow-x-auto px-4 pb-1" aria-label="مدیریت">
        {NAV.map(([href, label]) => (
          <Link
            key={href}
            href={href}
            className={cx(
              'min-h-touch shrink-0 content-center rounded-button px-3 text-sm',
              path === href ? 'bg-surface-raised font-bold' : 'text-text-muted',
            )}
          >
            {label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
