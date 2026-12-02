'use client';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  jFullDate,
  jTime,
  jWhen,
  Sheet,
  Skeleton,
  Tabs,
  toman,
  useToast,
} from '@vybe/ui';
import { useState } from 'react';

/** Design-system gallery (A7): every core component, in both themes. */
function Gallery() {
  const [tab, setTab] = useState<'a' | 'b'>('a');
  const [chip, setChip] = useState(true);
  const [open, setOpen] = useState(false);
  const toast = useToast();
  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h2 className="text-2xl font-black">دکمه‌ها</h2>
        <div className="flex flex-wrap gap-2">
          <Button>اصلی</Button>
          <Button variant="secondary">ثانویه</Button>
          <Button variant="ghost">شبح</Button>
          <Button variant="danger">خطر</Button>
          <Button loading>در حال ارسال</Button>
          <Button size="lg">بزرگ</Button>
        </div>
      </section>
      <section className="space-y-2">
        <h2 className="text-2xl font-black">چیپ و تب</h2>
        <div className="flex gap-2">
          <Chip active={chip} onClick={() => setChip(!chip)}>
            با رفقا
          </Chip>
          <Chip>تنهایی</Chip>
        </div>
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { value: 'a', label: 'این هفته' },
            { value: 'b', label: 'ذخیره‌ها' },
          ]}
        />
      </section>
      <section className="space-y-2">
        <h2 className="text-2xl font-black">کارت و اسکلتون</h2>
        <Card className="p-4">
          <p className="font-bold">کارت</p>
          <p className="text-text-muted">متن ثانویه با کنتراست کافی.</p>
          <p className="text-success">✓ ذخیره شد</p>
        </Card>
        <Skeleton className="h-24" />
      </section>
      <section className="space-y-2">
        <h2 className="text-2xl font-black">شیت و توست</h2>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setOpen(true)}>
            باز کردن شیت
          </Button>
          <Button variant="secondary" onClick={() => toast('ذخیره شد', { tone: 'success' })}>
            توست موفق
          </Button>
          <Button variant="secondary" onClick={() => toast('یه پیام معمولی')}>
            توست
          </Button>
        </div>
        <Sheet open={open} onClose={() => setOpen(false)} title="یه شیت پایین صفحه">
          <p className="text-text-muted">اکشن‌های اصلی همیشه پایین، جای شست.</p>
          <Button block className="mt-4" onClick={() => setOpen(false)}>
            باشه
          </Button>
        </Sheet>
      </section>
      <section className="space-y-2">
        <h2 className="text-2xl font-black">حالت خالی</h2>
        <Card>
          <EmptyState
            icon="🌙"
            title="امشب چیزی پیدا نکردیم"
            body="فیلترها رو شل‌تر کن."
            action={<Button variant="secondary">بدون فیلتر</Button>}
          />
        </Card>
      </section>
      <section className="space-y-1">
        <h2 className="text-2xl font-black">تاریخ شمسی</h2>
        <p>
          {jFullDate(new Date())} · {jTime(new Date())}
        </p>
        <p>{jWhen(new Date(Date.now() + 86400_000))}</p>
        <p>
          {toman(450000)} · {toman(1600000)} · {toman(0)}
        </p>
      </section>
    </div>
  );
}

export default function DevUiPage() {
  return (
    <div className="grid min-h-dvh md:grid-cols-2">
      {(['dark', 'light'] as const).map((t) => (
        <div key={t} data-theme={t} className="bg-bg p-4 text-text">
          <p className="mb-4 text-sm text-text-muted">
            تم: {t === 'dark' ? 'تیره (پیش‌فرض)' : 'روشن'}
          </p>
          <Gallery />
        </div>
      ))}
    </div>
  );
}
