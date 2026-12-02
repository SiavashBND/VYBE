'use client';
import type { StampProgress } from '@vybe/shared';
import { Button, EmptyState, Skeleton } from '@vybe/ui';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ExperienceForm, type Entry } from '@/components/ExperienceForm';
import { ShareCard } from '@/components/ShareCard';
import { api, HttpError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useApi } from '@/lib/use-api';

interface Preview {
  id: string;
  slug: string;
  name: string;
  category: { name: string; icon: string | null };
  area: string | null;
}
interface CheckInRes {
  checkIn: { id: string };
  business: { name: string };
}

/** The peak moment: scan → stamp animation + haptic → log → shareable card. */
export default function CheckInPage() {
  const { qrToken } = useParams<{ qrToken: string }>();
  const { me, ready } = useAuth();
  const router = useRouter();
  const preview = useApi<Preview>(`/checkin/${qrToken}`);
  const [phase, setPhase] = useState<'idle' | 'stamping' | 'log' | 'shared' | 'cooldown' | 'error'>(
    'idle',
  );
  const [checkIn, setCheckIn] = useState<CheckInRes | null>(null);
  const [done, setDone] = useState<{ entry: Entry; stamps: StampProgress[] } | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (!ready || !preview.data || started.current) return;
    if (!me) {
      router.replace(`/login?next=${encodeURIComponent(`/c/${qrToken}`)}`);
      return;
    }
    started.current = true;
    api<CheckInRes>(`/checkin/${qrToken}`, { method: 'POST' })
      .then((r) => {
        setCheckIn(r);
        setPhase('stamping');
        navigator.vibrate?.([30, 40, 60]);
        setTimeout(() => setPhase('log'), 1400);
      })
      .catch((e: unknown) =>
        setPhase(e instanceof HttpError && e.code === 'CHECKIN_COOLDOWN' ? 'cooldown' : 'error'),
      );
  }, [ready, me, preview.data, qrToken, router]);

  if (preview.error) {
    return (
      <main className="p-4">
        <EmptyState
          icon="🤔"
          title="این QR معتبر نیست"
          body="شاید کدش عوض شده. از خود مجموعه بپرس."
          action={
            <Link href="/">
              <Button>برو به کشف</Button>
            </Link>
          }
        />
      </main>
    );
  }
  const p = preview.data;
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col px-4 py-6">
      {!p ? (
        <Skeleton className="h-64" />
      ) : phase === 'stamping' || phase === 'idle' ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
          <div
            className={`grid size-48 place-items-center rounded-full bg-accent text-7xl shadow-soft ${phase === 'stamping' ? 'animate-stamp' : 'opacity-30'}`}
          >
            {p.category.icon ?? '✦'}
          </div>
          <div>
            <p className="text-text-muted">{phase === 'stamping' ? 'مهرش خورد!' : 'یه لحظه…'}</p>
            <h1 className="text-3xl font-black">{p.name}</h1>
          </div>
        </div>
      ) : phase === 'log' && checkIn ? (
        <div className="space-y-4 animate-rise">
          <div className="flex items-center gap-3">
            <span className="grid size-14 rotate-[-10deg] place-items-center rounded-full bg-accent text-3xl">
              {p.category.icon}
            </span>
            <div>
              <p className="text-sm text-success">✓ چک‌این شد</p>
              <h1 className="text-2xl font-black">{p.name}</h1>
            </div>
          </div>
          <ExperienceForm
            checkInId={checkIn.checkIn.id}
            onDone={(entry, stamps) => {
              setDone({ entry, stamps });
              setPhase('shared');
            }}
          />
        </div>
      ) : phase === 'shared' && done ? (
        <div className="space-y-4">
          <h1 className="text-2xl font-black">رفت تو پاسپورتت! 🎉</h1>
          <ShareCard entryId={done.entry.id} stamps={done.stamps} />
        </div>
      ) : phase === 'cooldown' ? (
        <EmptyState
          icon="⏳"
          title="همین تازگی اینجا چک‌این کردی"
          body="هر جا رو هر چهار ساعت یه بار می‌شه مهر زد."
          action={
            <Link href="/passport">
              <Button>ببین تو پاسپورت</Button>
            </Link>
          }
        />
      ) : (
        <EmptyState
          icon="📡"
          title="نشد!"
          body="یه بار دیگه QR رو اسکن کن."
          action={<Button onClick={() => location.reload()}>دوباره</Button>}
        />
      )}
    </main>
  );
}
