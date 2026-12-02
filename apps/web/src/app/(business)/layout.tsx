'use client';
import { Button, EmptyState, Skeleton } from '@vybe/ui';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useAuth } from '@/lib/auth';
import { useFlag, useFlagsLoaded } from '@/lib/flags';

export default function BusinessLayout({ children }: { children: ReactNode }) {
  const { me, ready } = useAuth();
  const enabled = useFlag('biz.panel');
  const loaded = useFlagsLoaded();
  return (
    <main className="mx-auto min-h-dvh max-w-3xl px-4 pb-16">
      <header className="flex min-h-[56px] items-center justify-between">
        <Link href="/biz" className="text-xl font-black">
          VYBE <span className="text-sm font-normal text-text-muted">برای کسب‌وکارها</span>
        </Link>
        <Link href="/" className="text-sm text-text-muted">
          اپ کاربر
        </Link>
      </header>
      {!ready || !loaded ? (
        <Skeleton className="h-48" />
      ) : !me ? (
        <EmptyState
          icon="🏪"
          title="صفحه‌ی کسب‌وکارت رو رایگان بساز"
          body="با شماره موبایل وارد شو و تو چند دقیقه صفحه‌ت آماده‌ست."
          action={
            <Link href="/login?next=/biz">
              <Button size="lg">ورود</Button>
            </Link>
          }
        />
      ) : !enabled ? (
        <EmptyState
          icon="🚧"
          title="پنل کسب‌وکار به‌زودی"
          body="داریم آماده‌ش می‌کنیم."
          action={<Link href="/">برگرد</Link>}
        />
      ) : (
        children
      )}
    </main>
  );
}
