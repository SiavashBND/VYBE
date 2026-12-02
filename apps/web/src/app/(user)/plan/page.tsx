'use client';
import type { DiscoveryCard } from '@vybe/shared';
import {
  Button,
  cx,
  dayKey,
  EmptyState,
  jDayNum,
  jMonth,
  jTime,
  jWeekdayShort,
  Skeleton,
  Tabs,
  weekDays,
} from '@vybe/ui';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { PageHeader } from '@/components/Header';
import { PlaceCard } from '@/components/PlaceCard';
import { RequireLogin } from '@/components/RequireLogin';
import { api } from '@/lib/api';
import { useFlag } from '@/lib/flags';
import { useApi } from '@/lib/use-api';

interface Entry {
  id: string;
  title: string;
  startsAt: string;
  remindAt: string | null;
  targetType: 'BUSINESS' | 'EVENT' | 'SERVICE' | null;
  targetId: string | null;
  status: 'PLANNED' | 'DONE' | 'SKIPPED';
}
interface Saved {
  id: string;
  card: DiscoveryCard | null;
}

function Week() {
  const [offset, setOffset] = useState(0);
  const days = useMemo(() => weekDays(new Date(Date.now() + offset * 7 * 86400_000)), [offset]);
  const from = days[0]!.toISOString();
  const to = new Date(days[6]!.getTime() + 86400_000).toISOString();
  const { data, loading, reload } = useApi<Entry[]>(`/me/planner?from=${from}&to=${to}`);
  const [selected, setSelected] = useState(dayKey(new Date()));
  const byDay = new Map<string, Entry[]>();
  for (const e of data ?? [])
    byDay.set(dayKey(e.startsAt), [...(byDay.get(dayKey(e.startsAt)) ?? []), e]);
  const list = byDay.get(selected) ?? [];
  const today = dayKey(new Date());

  const remove = async (id: string) => {
    await api(`/me/planner/${id}`, { method: 'DELETE' });
    void reload();
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <button
          className="min-h-touch px-2 text-sm text-text-muted"
          onClick={() => setOffset(offset - 1)}
        >
          هفته‌ی قبل
        </button>
        <span className="font-bold">{jMonth(days[3]!)}</span>
        <button
          className="min-h-touch px-2 text-sm text-text-muted"
          onClick={() => setOffset(offset + 1)}
        >
          هفته‌ی بعد
        </button>
      </div>
      <ol className="grid grid-cols-7 gap-1">
        {days.map((d) => {
          const k = dayKey(d);
          const n = byDay.get(k)?.length ?? 0;
          return (
            <li key={k}>
              <button
                onClick={() => setSelected(k)}
                aria-pressed={selected === k}
                className={cx(
                  'flex min-h-[68px] w-full flex-col items-center justify-center rounded-button text-sm',
                  selected === k ? 'bg-accent font-bold text-accent-on' : 'bg-surface',
                  k === today && selected !== k && 'ring-1 ring-text-muted',
                )}
              >
                <span className="text-xs">{jWeekdayShort(d)}</span>
                <span className="text-lg font-black">{jDayNum(d)}</span>
                <span
                  className={cx(
                    'size-1.5 rounded-full',
                    n ? (selected === k ? 'bg-accent-on' : 'bg-success') : 'bg-transparent',
                  )}
                />
              </button>
            </li>
          );
        })}
      </ol>
      <div className="mt-4 space-y-2">
        {loading && !data && <Skeleton className="h-16" />}
        {list.map((e) => (
          <div key={e.id} className="flex items-center gap-3 rounded-card bg-surface p-4">
            <div className="w-14 text-center font-black">{jTime(e.startsAt)}</div>
            <div className="flex-1">
              {e.targetType === 'BUSINESS' ? (
                <p className="font-bold">{e.title}</p>
              ) : e.targetType === 'EVENT' ? (
                <Link className="font-bold underline" href={`/event/${e.targetId}`}>
                  {e.title}
                </Link>
              ) : (
                <p className="font-bold">{e.title}</p>
              )}
              {e.remindAt && (
                <p className="text-xs text-text-muted">⏰ یادآوری ساعت {jTime(e.remindAt)}</p>
              )}
            </div>
            <button
              aria-label="حذف"
              className="min-h-touch min-w-touch text-text-muted"
              onClick={() => remove(e.id)}
            >
              ✕
            </button>
          </div>
        ))}
        {data && list.length === 0 && (
          <EmptyState
            icon="🗓️"
            title="این روز خالیه"
            body="یه جای خوب پیدا کن و بذارش تو برنامه."
            action={
              <Link href="/">
                <Button variant="secondary">پیشنهاد بده</Button>
              </Link>
            }
          />
        )}
      </div>
    </div>
  );
}

function SavedList() {
  const { data, loading } = useApi<Saved[]>('/me/saved');
  if (loading && !data) return <Skeleton className="aspect-square w-1/2" />;
  const cards = (data ?? []).map((s) => s.card).filter((c): c is DiscoveryCard => Boolean(c));
  if (!cards.length) {
    return (
      <EmptyState
        icon="💛"
        title="هنوز چیزی ذخیره نکردی"
        body="روی قلب هر جا بزنی، اینجا جمع می‌شه."
        action={
          <Link href="/">
            <Button variant="secondary">بریم کشف کنیم</Button>
          </Link>
        }
      />
    );
  }
  return (
    <div className="grid grid-cols-2 gap-3">
      {cards.map((c) => (
        <PlaceCard key={c.id} card={c} size="sm" />
      ))}
    </div>
  );
}

export default function PlanPage() {
  const [tab, setTab] = useState<'week' | 'saved'>('week');
  const enabled = useFlag('planner');
  return (
    <div>
      <PageHeader title="برنامه" />
      <RequireLogin
        icon="🗓️"
        title="برنامه‌هات اینجا جمع می‌شن"
        body="وارد شو تا ذخیره‌ها و برنامه‌هات همه‌جا همراهت باشن."
      >
        {!enabled ? (
          <EmptyState
            icon="🚧"
            title="برنامه‌ریز به‌زودی میاد"
            body="داریم آماده‌ش می‌کنیم."
            action={<Link href="/">برگرد به کشف</Link>}
          />
        ) : (
          <>
            <Tabs
              className="mb-4"
              value={tab}
              onChange={setTab}
              items={[
                { value: 'week', label: 'این هفته' },
                { value: 'saved', label: 'ذخیره‌ها' },
              ]}
            />
            {tab === 'week' ? <Week /> : <SavedList />}
          </>
        )}
      </RequireLogin>
    </div>
  );
}
