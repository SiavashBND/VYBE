'use client';
import { Button, EmptyState, Skeleton } from '@vybe/ui';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { useAuth } from '@/lib/auth';

export function RequireLogin({
  children,
  icon,
  title,
  body,
}: {
  children: ReactNode;
  icon: string;
  title: string;
  body: string;
}) {
  const { me, ready } = useAuth();
  const path = usePathname();
  if (!ready) return <Skeleton className="mt-6 h-40" />;
  if (!me) {
    return (
      <EmptyState
        icon={icon}
        title={title}
        body={body}
        action={
          <Link href={`/login?next=${encodeURIComponent(path ?? '/')}`}>
            <Button size="lg">ورود با شماره موبایل</Button>
          </Link>
        }
      />
    );
  }
  return <>{children}</>;
}
