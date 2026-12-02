'use client';
import type { StampProgress } from '@vybe/shared';
import { Button, Chip, cx, useToast } from '@vybe/ui';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/use-api';

export interface Entry {
  id: string;
  title: string;
  verified: boolean;
  createdAt: string;
}

interface Category {
  id: string;
  slug: string;
  name: string;
  icon: string | null;
}

async function uploadPhoto(file: File): Promise<string> {
  const type = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
    ? file.type
    : 'image/jpeg';
  const up = await api<{ url: string; key: string; headers: Record<string, string> }>(
    '/media/uploads',
    { method: 'POST', body: { contentType: type } },
  );
  const res = await fetch(up.url.replace(/^https?:\/\/[^/]+/, ''), {
    method: 'PUT',
    headers: up.headers,
    body: file,
  });
  if (!res.ok) throw new Error('upload failed');
  return up.key;
}

/** Polls stamps for ones earned after `since` (the stamp job runs async). */
async function newStamps(since: string): Promise<StampProgress[]> {
  for (let i = 0; i < 4; i++) {
    await new Promise((r) => setTimeout(r, 600));
    const all = await api<StampProgress[]>('/me/stamps').catch(() => []);
    const fresh = all.filter((s) => s.earnedAt && s.earnedAt >= since);
    if (fresh.length) return fresh;
  }
  return [];
}

/** Log an experience. With a check-in it's verified and can be rated. */
export function ExperienceForm({
  checkInId,
  defaultTitle,
  onDone,
}: {
  checkInId?: string;
  defaultTitle?: string;
  onDone: (entry: Entry, stamps: StampProgress[]) => void;
}) {
  const verified = Boolean(checkInId);
  const toast = useToast();
  const cats = useApi<Category[]>(verified ? null : '/categories');
  const [title, setTitle] = useState(defaultTitle ?? '');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [rating, setRating] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      const entry = await api<Entry>('/me/passport', {
        method: 'POST',
        body: verified
          ? { checkInId, note: note || undefined, rating: rating || undefined }
          : { title, categoryId, note: note || undefined },
      });
      if (file)
        await api(`/me/passport/${entry.id}/photo`, {
          method: 'POST',
          body: { key: await uploadPhoto(file) },
        }).catch(() => toast('عکس آپلود نشد، بعداً اضافه کن'));
      onDone(entry, await newStamps(entry.createdAt));
    } catch {
      toast('ثبت نشد! دوباره امتحان کن');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {!verified && (
        <>
          <label className="block">
            <span className="mb-1 block text-sm text-text-muted">کجا بودی / چی کار کردی؟</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="min-h-[52px] w-full rounded-button bg-surface-raised px-4 outline-none"
              placeholder="مثلاً پیاده‌روی دربند"
            />
          </label>
          <div className="flex flex-wrap gap-2" role="group" aria-label="دسته">
            {cats.data?.map((c) => (
              <Chip key={c.id} active={categoryId === c.id} onClick={() => setCategoryId(c.id)}>
                {c.icon} {c.name}
              </Chip>
            ))}
          </div>
        </>
      )}
      {verified && (
        <div>
          <p className="mb-1 text-sm text-text-muted">چطور بود؟</p>
          <div className="flex gap-1" role="radiogroup" aria-label="امتیاز">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} ستاره`}
                onClick={() => setRating(n)}
                className={cx(
                  'min-h-touch min-w-touch text-3xl',
                  n <= rating ? 'text-accent-to' : 'text-border',
                )}
              >
                ★
              </button>
            ))}
          </div>
        </div>
      )}
      <label className="block">
        <span className="mb-1 block text-sm text-text-muted">یه یادداشت کوتاه (اختیاری)</span>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          maxLength={1000}
          className="w-full rounded-button bg-surface-raised p-4 outline-none"
          placeholder="بهترین لحظه‌ش چی بود؟"
        />
      </label>
      <label className="flex min-h-touch cursor-pointer items-center gap-2 rounded-button border border-dashed border-border px-4 text-sm text-text-muted">
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
        📷 {file ? file.name : 'یه عکس از خودت اونجا (اختیاری)'}
      </label>
      <Button
        size="lg"
        block
        loading={busy}
        disabled={!verified && (!title || !categoryId)}
        onClick={submit}
      >
        بزن تو پاسپورت
      </Button>
    </div>
  );
}
