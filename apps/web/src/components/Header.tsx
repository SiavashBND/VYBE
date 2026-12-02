'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { IconBack } from './icons';

export function PageHeader({
  title,
  back,
  action,
}: {
  title?: string;
  back?: boolean | string;
  action?: ReactNode;
}) {
  const router = useRouter();
  return (
    <header className="sticky top-0 z-30 -mx-4 mb-2 flex min-h-[56px] items-center gap-2 bg-bg/90 px-4 backdrop-blur">
      {back &&
        (typeof back === 'string' ? (
          <Link
            href={back}
            aria-label="برگشت"
            className="-ms-2 flex min-h-touch min-w-touch items-center justify-center"
          >
            <IconBack />
          </Link>
        ) : (
          <button
            aria-label="برگشت"
            onClick={() => router.back()}
            className="-ms-2 flex min-h-touch min-w-touch items-center justify-center"
          >
            <IconBack />
          </button>
        ))}
      {title && <h1 className="flex-1 truncate text-xl font-black">{title}</h1>}
      {action}
    </header>
  );
}
