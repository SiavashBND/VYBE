'use client';
import { Button, Sheet, useToast } from '@vybe/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useFlag } from '@/lib/flags';

const REASONS = ['اطلاعات غلطه', 'بسته شده', 'محتوای نامناسب', 'یه چیز دیگه'];

export function ReportButton({ targetType, targetId }: { targetType: string; targetId: string }) {
  const enabled = useFlag('reports');
  const { me } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  if (!enabled) return null;
  const send = async (reason: string) => {
    await api('/reports', { method: 'POST', body: { targetType, targetId, reason } }).catch(
      () => undefined,
    );
    setOpen(false);
    toast('ممنون که گفتی، بررسی می‌کنیم 🙏');
  };
  return (
    <>
      <button
        className="min-h-touch text-sm text-text-muted underline"
        onClick={() => (me ? setOpen(true) : router.push('/login'))}
      >
        گزارش مشکل
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="چی شده؟">
        <div className="flex flex-col gap-2">
          {REASONS.map((r) => (
            <Button key={r} variant="secondary" block onClick={() => send(r)}>
              {r}
            </Button>
          ))}
        </div>
      </Sheet>
    </>
  );
}
