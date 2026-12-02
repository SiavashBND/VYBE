'use client';
import { Button, Sheet } from '@vybe/ui';
import { useRouter } from 'next/navigation';
import { useSaved } from '@/lib/saved';

/** Asked right after the first guest save (low friction: save first, sign up second). */
export function SignupNudge() {
  const { askSignup, dismissSignup } = useSaved();
  const router = useRouter();
  return (
    <Sheet open={askSignup} onClose={dismissSignup} title="ذخیره شد! 💛">
      <p className="mb-4 text-text-muted">
        یه حساب بساز که ذخیره‌هات گم نشن و بتونی برنامه بچینی. فقط با شماره موبایل، کمتر از یه
        دقیقه.
      </p>
      <div className="flex flex-col gap-2">
        <Button
          size="lg"
          block
          onClick={() => {
            dismissSignup();
            router.push(`/login?next=${encodeURIComponent(location.pathname)}`);
          }}
        >
          بزن بریم
        </Button>
        <Button variant="ghost" block onClick={dismissSignup}>
          بعداً
        </Button>
      </div>
    </Sheet>
  );
}
