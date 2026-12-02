'use client';
import type { StampProgress } from '@vybe/shared';
import { EmptyState, faNum, jDate, Skeleton } from '@vybe/ui';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { PageHeader } from '@/components/Header';
import { useApi } from '@/lib/use-api';

interface Profile {
  name: string | null;
  username: string;
  bio: string | null;
  city: { name: string } | null;
  experiences: number;
  stamps: StampProgress[];
  highlights: Array<{
    id: string;
    title: string;
    verified: boolean;
    happenedAt: string;
    category: { icon: string | null; name: string };
    business: { slug: string } | null;
  }>;
}

export default function PublicProfilePage() {
  const { username } = useParams<{ username: string }>();
  const { data: p, loading, error } = useApi<Profile>(`/users/${username}`);
  if (loading && !p) return <Skeleton className="mt-6 h-48" />;
  if (error || !p)
    return (
      <EmptyState
        icon="🙈"
        title="این پروفایل خصوصیه یا وجود نداره"
        action={
          <Link href="/" className="font-bold text-accent-from">
            برگرد به کشف
          </Link>
        }
      />
    );
  return (
    <div className="space-y-5">
      <PageHeader back />
      <header className="text-center">
        <div className="mx-auto grid size-20 place-items-center rounded-full bg-surface-raised text-3xl font-black">
          {(p.name ?? p.username).slice(0, 1)}
        </div>
        <h1 className="mt-2 text-2xl font-black">{p.name ?? p.username}</h1>
        <p className="text-sm text-text-muted" dir="ltr">
          @{p.username}
        </p>
        <p className="mt-1 text-sm">
          {faNum(p.experiences)} تجربه{p.city ? ` · ${p.city.name}` : ''}
        </p>
        {p.bio && <p className="mt-2 text-text-muted">{p.bio}</p>}
      </header>
      {p.stamps.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2">
          {p.stamps.map((s) => (
            <span
              key={s.slug}
              title={s.name}
              className="grid size-12 rotate-[-8deg] place-items-center rounded-full bg-accent text-2xl"
            >
              {s.iconUrl}
            </span>
          ))}
        </div>
      )}
      <ul className="space-y-2">
        {p.highlights.map((h) => (
          <li key={h.id} className="flex items-center gap-3 rounded-card bg-surface p-3">
            <span className="text-2xl">{h.category.icon}</span>
            <div className="flex-1">
              {h.business ? (
                <Link
                  href={`/place/${encodeURIComponent(h.business.slug)}`}
                  className="font-bold underline"
                >
                  {h.title}
                </Link>
              ) : (
                <p className="font-bold">{h.title}</p>
              )}
              <p className="text-xs text-text-muted">
                {jDate(h.happenedAt)} {h.verified && '· ✓'}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
