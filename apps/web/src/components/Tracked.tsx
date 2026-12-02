'use client';
import { cx } from '@vybe/ui';
import type { ReactNode } from 'react';
import { api } from '@/lib/api';

/** Contact/booking links: every click is logged (product rule), then the link opens. */
export function TrackedLink({
  href,
  type,
  businessId,
  eventId,
  target,
  className,
  children,
}: {
  href: string;
  type: 'CLICK_CONTACT' | 'CLICK_BOOKING';
  businessId?: string;
  eventId?: string;
  target: string;
  className?: string;
  children: ReactNode;
}) {
  const external = /^https?:/.test(href);
  return (
    <a
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      onClick={() => {
        // Fire-and-forget; uses keepalive so navigation doesn't cancel it.
        void api('/track/click', {
          method: 'POST',
          body: { type, businessId, eventId, target },
          keepalive: true,
        }).catch(() => undefined);
      }}
      className={cx(
        'inline-flex min-h-touch items-center justify-center gap-2 rounded-button px-4 font-bold',
        className,
      )}
    >
      {children}
    </a>
  );
}
