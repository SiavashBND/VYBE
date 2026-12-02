'use client';
import { atTehran, Button, Chip, jDayNum, jWeekdayShort, jWhen, Sheet, useToast } from '@vybe/ui';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useFlag } from '@/lib/flags';
import type { SaveTarget } from '@/lib/saved';

const TIMES = [
  { h: 10, label: 'صبح' },
  { h: 14, label: 'ظهر' },
  { h: 18, label: 'عصر' },
  { h: 20, label: 'شب' },
  { h: 22, label: 'آخر شب' },
];
const REMINDERS = [
  { min: 0, label: 'نه' },
  { min: 60, label: 'یه ساعت قبل' },
  { min: 180, label: 'سه ساعت قبل' },
];

/** "Add to plan" sheet: Jalali day strip + time of day + reminder. */
export function AddToPlan({
  open,
  onClose,
  target,
  title,
  fixedStart,
}: {
  open: boolean;
  onClose: () => void;
  target: SaveTarget;
  title: string;
  fixedStart?: string;
}) {
  const { me } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const enabled = useFlag('planner');
  const remindersOn = useFlag('planner.reminders');
  const days = useMemo(
    () => Array.from({ length: 14 }, (_, i) => new Date(Date.now() + i * 86400_000)),
    [],
  );
  const [day, setDay] = useState(0);
  const [hour, setHour] = useState(20);
  const [remind, setRemind] = useState(60);
  const [busy, setBusy] = useState(false);

  if (!enabled) return null;
  const startsAt = fixedStart ? new Date(fixedStart) : atTehran(days[day]!, hour);

  const submit = async () => {
    if (!me) {
      router.push(`/login?next=${encodeURIComponent(location.pathname)}`);
      return;
    }
    setBusy(true);
    try {
      await api('/me/planner', {
        method: 'POST',
        body: {
          ...target,
          startsAt: startsAt.toISOString(),
          remindAt:
            remindersOn && remind
              ? new Date(startsAt.getTime() - remind * 60_000).toISOString()
              : undefined,
        },
      });
      onClose();
      toast('رفت تو برنامه‌ت ✓', {
        tone: 'success',
        action: { label: 'ببین', onClick: () => router.push('/plan') },
      });
    } catch {
      toast('نشد! یه زمان دیگه امتحان کن');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title={`${title} · کِی می‌ری؟`}>
      {!fixedStart && (
        <>
          <div
            className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none]"
            role="group"
            aria-label="روز"
          >
            {days.map((d, i) => (
              <button
                key={i}
                onClick={() => setDay(i)}
                aria-pressed={day === i}
                className={`flex min-h-[64px] min-w-[56px] shrink-0 flex-col items-center justify-center rounded-button border text-sm ${
                  day === i
                    ? 'border-transparent bg-accent font-bold text-accent-on'
                    : 'border-border bg-surface-raised'
                }`}
              >
                <span>{i === 0 ? 'امروز' : i === 1 ? 'فردا' : jWeekdayShort(d)}</span>
                <span className="text-lg font-black">{jDayNum(d)}</span>
              </button>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="ساعت">
            {TIMES.map((t) => (
              <Chip key={t.h} active={hour === t.h} onClick={() => setHour(t.h)}>
                {t.label}
              </Chip>
            ))}
          </div>
        </>
      )}
      {remindersOn && (
        <div className="mt-4">
          <p className="mb-2 text-sm text-text-muted">یادت بندازیم؟</p>
          <div className="flex flex-wrap gap-2">
            {REMINDERS.map((r) => (
              <Chip key={r.min} active={remind === r.min} onClick={() => setRemind(r.min)}>
                {r.label}
              </Chip>
            ))}
          </div>
        </div>
      )}
      <p className="mt-4 text-sm text-text-muted">{jWhen(startsAt)}</p>
      <Button size="lg" block className="mt-3" loading={busy} onClick={submit}>
        {me ? 'بذار تو برنامه' : 'ورود و ثبت برنامه'}
      </Button>
    </Sheet>
  );
}
