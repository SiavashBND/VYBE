'use client';
import type { StampProgress } from '@vybe/shared';
import { Button, cx, EmptyState, faNum, jDate, Skeleton } from '@vybe/ui';
import Link from 'next/link';
import { PageHeader } from '@/components/Header';
import { RequireLogin } from '@/components/RequireLogin';
import { useFlag } from '@/lib/flags';
import { useApi } from '@/lib/use-api';

interface Stats {
  total: number;
  verified: number;
  thisWeek: number;
  categories: Array<{ slug: string; name: string; icon: string | null; count: number }>;
}
interface EntryRow {
  id: string;
  title: string;
  note: string | null;
  verified: boolean;
  rating: number | null;
  photoUrl: string | null;
  happenedAt: string;
  category: { name: string; icon: string | null };
}

function Album({ stamps }: { stamps: StampProgress[] }) {
  return (
    <section aria-labelledby="album" className="rounded-card bg-surface p-4">
      <h2 id="album" className="mb-3 text-lg font-black">
        آلبوم مهرها
      </h2>
      <ul className="grid grid-cols-3 gap-3">
        {stamps.map((s) => (
          <li key={s.slug} className="flex flex-col items-center gap-1 text-center">
            <span
              className={cx(
                'grid size-20 place-items-center rounded-full text-3xl',
                s.earned
                  ? 'rotate-[-8deg] bg-accent shadow-soft'
                  : 'border-2 border-dashed border-border opacity-60 grayscale',
              )}
              aria-label={
                s.earned
                  ? `${s.name} (گرفتی)`
                  : `${s.name} (${faNum(s.current)} از ${faNum(s.target)})`
              }
            >
              {s.iconUrl}
            </span>
            <span className={cx('text-xs', s.earned ? 'font-bold' : 'text-text-muted')}>
              {s.name}
            </span>
            {!s.earned && (
              <span className="w-full">
                <span className="block h-1.5 overflow-hidden rounded-full bg-surface-raised">
                  <span
                    className="block h-full rounded-full bg-text-muted"
                    style={{ width: `${(s.current / s.target) * 100}%` }}
                  />
                </span>
                <span className="text-[11px] text-text-muted">
                  {faNum(s.current)} از {faNum(s.target)}
                </span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Passport() {
  const stampsOn = useFlag('passport.stamps');
  const stats = useApi<Stats>('/me/passport/stats');
  const stamps = useApi<StampProgress[]>(stampsOn ? '/me/stamps' : null);
  const entries = useApi<{ items: EntryRow[] }>('/me/passport?limit=30');

  if (stats.loading && !stats.data) return <Skeleton className="h-64" />;
  const s = stats.data;
  return (
    <div className="space-y-5">
      {s && (
        <section className="grid grid-cols-3 gap-2 text-center">
          {[
            [s.total, 'تجربه'],
            [s.verified, 'با QR'],
            [s.thisWeek, 'این هفته'],
          ].map(([n, label]) => (
            <div key={label} className="rounded-card bg-surface p-3">
              <p className="text-2xl font-black">{faNum(n as number)}</p>
              <p className="text-xs text-text-muted">{label}</p>
            </div>
          ))}
        </section>
      )}
      {stamps.data && <Album stamps={stamps.data} />}
      {s && (
        <section aria-label="دسته‌ها" className="space-y-2">
          {s.categories.map((c) => (
            <div key={c.slug} className="flex items-center gap-3">
              <span className="w-8 text-center text-xl" aria-hidden>
                {c.icon}
              </span>
              <span className="w-28 text-sm">{c.name}</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface">
                <span
                  className="block h-full rounded-full bg-success"
                  style={{ width: `${Math.min(100, c.count * 10)}%` }}
                />
              </span>
              <span className="w-14 text-start text-xs text-text-muted">
                {faNum(c.count)} از ۱۰
              </span>
            </div>
          ))}
        </section>
      )}
      <section aria-labelledby="timeline">
        <h2 id="timeline" className="mb-2 text-lg font-black">
          تجربه‌هام
        </h2>
        {entries.data?.items.length === 0 && (
          <EmptyState
            icon="🎫"
            title="پاسپورتت هنوز خالیه"
            body="هر جا رفتی QR رو اسکن کن تا اولین مهرت رو بگیری."
            action={
              <Link href="/">
                <Button>یه جای خوب پیدا کن</Button>
              </Link>
            }
          />
        )}
        <ol className="space-y-2">
          {entries.data?.items.map((e) => (
            <li key={e.id} className="flex gap-3 rounded-card bg-surface p-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-surface-raised text-2xl">
                {e.category.icon}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">
                  {e.title} {e.verified && <span className="text-xs text-success">✓ تأییدشده</span>}
                </p>
                <p className="text-xs text-text-muted">
                  {jDate(e.happenedAt)}
                  {e.rating ? ` · ${'★'.repeat(e.rating)}` : ''}
                </p>
                {e.note && <p className="mt-1 line-clamp-2 text-sm text-text-muted">{e.note}</p>}
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

export default function PassportPage() {
  const enabled = useFlag('passport');
  return (
    <div>
      <PageHeader
        title="پاسپورت تجربه"
        action={
          enabled && (
            <Link
              href="/passport/new"
              className="min-h-touch content-center rounded-button bg-surface px-3 text-sm font-bold"
            >
              + ثبت تجربه
            </Link>
          )
        }
      />
      <RequireLogin
        icon="🎫"
        title="پاسپورت تجربه‌هات"
        body="هر جا بری مهرش رو می‌گیری. وارد شو تا آلبومت شروع شه."
      >
        {enabled ? (
          <Passport />
        ) : (
          <EmptyState
            icon="🚧"
            title="پاسپورت به‌زودی"
            body="داریم آماده‌ش می‌کنیم."
            action={<Link href="/">برگرد به کشف</Link>}
          />
        )}
      </RequireLogin>
    </div>
  );
}
