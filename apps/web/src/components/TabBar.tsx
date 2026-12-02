'use client';
import { cx } from '@vybe/ui';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconCalendar, IconCompass, IconPassport, IconUser } from './icons';

/** The 4 pillars. Lives in the thumb zone. */
const TABS = [
  {
    href: '/',
    label: 'کشف',
    icon: IconCompass,
    match: (p: string) =>
      p === '/' || p.startsWith('/explore') || p.startsWith('/place') || p.startsWith('/event'),
  },
  {
    href: '/plan',
    label: 'برنامه',
    icon: IconCalendar,
    match: (p: string) => p.startsWith('/plan'),
  },
  {
    href: '/passport',
    label: 'پاسپورت',
    icon: IconPassport,
    match: (p: string) => p.startsWith('/passport'),
  },
  {
    href: '/profile',
    label: 'پروفایل',
    icon: IconUser,
    match: (p: string) => p.startsWith('/profile') || p.startsWith('/notifications'),
  },
];

export function TabBar() {
  const path = usePathname() ?? '/';
  return (
    <nav
      aria-label="منوی اصلی"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto flex max-w-lg">
        {TABS.map((t) => {
          const active = t.match(path);
          const Icon = t.icon;
          return (
            <li key={t.href} className="flex-1">
              <Link
                href={t.href}
                aria-current={active ? 'page' : undefined}
                className={cx(
                  'flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-xs',
                  active ? 'font-bold text-accent-from' : 'text-text-muted',
                )}
              >
                <Icon width={22} height={22} />
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
