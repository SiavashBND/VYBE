'use client';
import type { StampProgress } from '@vybe/shared';
import { useState } from 'react';
import { ExperienceForm, type Entry } from '@/components/ExperienceForm';
import { PageHeader } from '@/components/Header';
import { RequireLogin } from '@/components/RequireLogin';
import { ShareCard } from '@/components/ShareCard';

export default function NewEntryPage() {
  const [done, setDone] = useState<{ entry: Entry; stamps: StampProgress[] } | null>(null);
  return (
    <div>
      <PageHeader title={done ? 'ثبت شد! 🎉' : 'ثبت تجربه'} back="/passport" />
      <RequireLogin icon="🎫" title="اول وارد شو" body="تا تجربه‌هات تو پاسپورتت بمونن.">
        {done ? (
          <ShareCard entryId={done.entry.id} stamps={done.stamps} />
        ) : (
          <ExperienceForm onDone={(entry, stamps) => setDone({ entry, stamps })} />
        )}
        {!done && (
          <p className="mt-4 text-center text-xs text-text-muted">
            امتیاز دادن فقط بعد از چک‌این با QR همون‌جاست.
          </p>
        )}
      </RequireLogin>
    </div>
  );
}
