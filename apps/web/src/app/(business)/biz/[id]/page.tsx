'use client';
import {
  Button,
  Card,
  Chip,
  cx,
  faCount,
  jDate,
  jWhen,
  Skeleton,
  Tabs,
  toman,
  useToast,
} from '@vybe/ui';
import { COMPANION_TAGS } from '@vybe/shared';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Cover } from '@/components/Cover';
import { api, apiBlobUrl } from '@/lib/api';
import { useApi } from '@/lib/use-api';

type Hours = Record<string, Array<[string, string]>>;
interface Biz {
  id: string;
  name: string;
  slug: string;
  status: string;
  description: string | null;
  address: string | null;
  phone: string | null;
  instagram: string | null;
  website: string | null;
  bookingUrl: string | null;
  priceLevel: string | null;
  tags: string[];
  openingHours: Hours | null;
  coverUrl: string | null;
  checkInUrl: string;
  isFoundingPartner: boolean;
  category: { name: string; icon: string | null };
  gallery: Array<{ id: string; url: string }>;
}
interface Stats {
  level: string;
  totals: Record<string, number>;
  daily?: Array<{ day: string } & Record<string, number>>;
}
interface Service {
  id: string;
  title: string;
  priceFrom: number | null;
  priceTo: number | null;
  active: boolean;
}
interface Ev {
  id: string;
  title: string;
  startsAt: string;
  status: string;
}

const LABELS: Record<string, string> = {
  VIEW_BUSINESS: 'بازدید صفحه',
  CLICK_CONTACT: 'کلیک تماس',
  CLICK_BOOKING: 'کلیک رزرو',
  SAVE: 'ذخیره',
  CHECKIN: 'چک‌این',
  SHARE_CARD: 'اشتراک کارت',
};
const DAYS: Array<[string, string]> = [
  ['sat', 'شنبه'],
  ['sun', 'یکشنبه'],
  ['mon', 'دوشنبه'],
  ['tue', 'سه‌شنبه'],
  ['wed', 'چهارشنبه'],
  ['thu', 'پنجشنبه'],
  ['fri', 'جمعه'],
];
const field = 'min-h-touch w-full rounded-button bg-surface-raised px-3 outline-none';

function Dashboard({ id }: { id: string }) {
  const stats = useApi<Stats>(`/biz/${id}/stats`);
  const sub = useApi<{
    tier: string;
    subscription: { endsAt: string | null; source: string } | null;
  }>(`/biz/${id}/subscription`);
  const s = stats.data;
  const max = Math.max(1, ...(s?.daily?.map((d) => d.VIEW_BUSINESS ?? 0) ?? [1]));
  return (
    <div className="space-y-4">
      {sub.data && (
        <Card className="flex items-center justify-between p-4">
          <span>
            پلن:{' '}
            <b>
              {sub.data.tier === 'FREE'
                ? 'رایگان'
                : sub.data.tier === 'PLUS'
                  ? 'بیزنس پلاس'
                  : 'بیزنس وی‌آی‌پی'}
            </b>
            {sub.data.subscription?.source === 'founding_partner' && (
              <span className="ms-2 text-xs text-success">شریک مؤسس 🌱</span>
            )}
          </span>
          {sub.data.subscription?.endsAt && (
            <span className="text-sm text-text-muted">
              تا {jDate(sub.data.subscription.endsAt)}
            </span>
          )}
        </Card>
      )}
      <p className="text-sm text-text-muted">۳۰ روز گذشته</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {s
          ? Object.entries(LABELS).map(([k, label]) => (
              <Card key={k} className="p-4">
                <p className="text-2xl font-black">{faCount(s.totals[k] ?? 0)}</p>
                <p className="text-xs text-text-muted">{label}</p>
              </Card>
            ))
          : Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-20" />)}
      </div>
      {s?.daily ? (
        <Card className="p-4">
          <p className="mb-2 text-sm font-bold">بازدید روزانه</p>
          <div className="flex h-32 items-end gap-1" role="img" aria-label="نمودار بازدید روزانه">
            {s.daily.map((d) => (
              <div
                key={d.day}
                title={`${jDate(d.day)}: ${faCount(d.VIEW_BUSINESS ?? 0)}`}
                className="flex-1 rounded-t bg-text-muted"
                style={{ height: `${((d.VIEW_BUSINESS ?? 0) / max) * 100}%` }}
              />
            ))}
          </div>
        </Card>
      ) : (
        s && (
          <p className="rounded-card border border-dashed border-border p-4 text-sm text-text-muted">
            آمار روزانه و جزئیات با پلن بیزنس پلاس فعال می‌شه.
          </p>
        )
      )}
    </div>
  );
}

function HoursEditor({ value, onChange }: { value: Hours; onChange: (h: Hours) => void }) {
  return (
    <div className="space-y-1">
      {DAYS.map(([k, label]) => {
        const r = value[k]?.[0];
        return (
          <div key={k} className="flex items-center gap-2 text-sm">
            <span className="w-20">{label}</span>
            <input
              type="time"
              aria-label={`${label} از`}
              value={r?.[0] ?? ''}
              onChange={(e) =>
                onChange({
                  ...value,
                  [k]: e.target.value ? [[e.target.value, r?.[1] ?? '23:00']] : [],
                })
              }
              className={cx(field, 'w-28')}
            />
            <input
              type="time"
              aria-label={`${label} تا`}
              value={r?.[1] ?? ''}
              onChange={(e) => onChange({ ...value, [k]: [[r?.[0] ?? '09:00', e.target.value]] })}
              className={cx(field, 'w-28')}
            />
          </div>
        );
      })}
    </div>
  );
}

function Profile({ biz, onSaved }: { biz: Biz; onSaved: () => void }) {
  const toast = useToast();
  const [f, setF] = useState({
    name: biz.name,
    description: biz.description ?? '',
    address: biz.address ?? '',
    phone: biz.phone ?? '',
    instagram: biz.instagram ?? '',
    website: biz.website ?? '',
    bookingUrl: biz.bookingUrl ?? '',
    priceLevel: biz.priceLevel,
    tags: biz.tags,
    openingHours: biz.openingHours ?? {},
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF({ ...f, [k]: v });
  const save = async () => {
    const body = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== '' && v !== null));
    try {
      await api(`/biz/${biz.id}`, { method: 'PATCH', body });
      toast('ذخیره شد', { tone: 'success' });
      onSaved();
    } catch {
      toast('یه چیزی درست نیست؛ لینک‌ها و ساعت‌ها رو چک کن');
    }
  };
  return (
    <div className="space-y-3">
      {(['name', 'address', 'phone', 'instagram', 'website', 'bookingUrl'] as const).map((k) => (
        <label key={k} className="block text-sm">
          <span className="mb-1 block text-text-muted">
            {
              {
                name: 'اسم',
                address: 'آدرس',
                phone: 'تلفن',
                instagram: 'اینستاگرام',
                website: 'وبسایت',
                bookingUrl: 'لینک رزرو (سایت/صفحه‌ی خودتون)',
              }[k]
            }
          </span>
          <input
            dir={k === 'name' || k === 'address' ? 'rtl' : 'ltr'}
            value={f[k]}
            onChange={(e) => set(k, e.target.value)}
            className={field}
          />
        </label>
      ))}
      <label className="block text-sm">
        <span className="mb-1 block text-text-muted">درباره</span>
        <textarea
          value={f.description}
          onChange={(e) => set('description', e.target.value)}
          rows={4}
          className="w-full rounded-button bg-surface-raised p-3 outline-none"
        />
      </label>
      <div className="flex flex-wrap gap-2">
        {(['LOW', 'MID', 'HIGH'] as const).map((p, i) => (
          <Chip key={p} active={f.priceLevel === p} onClick={() => set('priceLevel', p)}>
            {['اقتصادی', 'متوسط', 'لاکچری'][i]}
          </Chip>
        ))}
      </div>
      <p className="text-sm text-text-muted">برای کی مناسبه؟ (برای فیلتر «الان چی کار کنم؟»)</p>
      <div className="flex flex-wrap gap-2">
        {Object.values(COMPANION_TAGS).map((t) => (
          <Chip
            key={t.tag}
            active={f.tags.includes(t.tag)}
            onClick={() =>
              set(
                'tags',
                f.tags.includes(t.tag) ? f.tags.filter((x) => x !== t.tag) : [...f.tags, t.tag],
              )
            }
          >
            {t.label}
          </Chip>
        ))}
      </div>
      <p className="text-sm text-text-muted">ساعت کاری</p>
      <HoursEditor value={f.openingHours} onChange={(h) => set('openingHours', h)} />
      <Button size="lg" block onClick={save}>
        ذخیره
      </Button>
    </div>
  );
}

function Services({ id }: { id: string }) {
  const { data, reload } = useApi<Service[]>(`/biz/${id}/services`);
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  return (
    <div className="space-y-3">
      {data
        ?.filter((s) => s.active)
        .map((s) => (
          <Card key={s.id} className="flex items-center justify-between p-4">
            <span className="font-bold">
              {s.title}{' '}
              <span className="text-sm font-normal text-text-muted">{toman(s.priceFrom)}</span>
            </span>
            <button
              className="min-h-touch text-sm text-text-muted"
              onClick={async () => {
                await api(`/biz/${id}/services/${s.id}`, { method: 'DELETE' });
                void reload();
              }}
            >
              حذف
            </button>
          </Card>
        ))}
      <Card className="space-y-2 p-4">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="اسم خدمت (مثلاً کلاس مقدماتی)"
          className={field}
        />
        <input
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="قیمت از (تومان)"
          inputMode="numeric"
          dir="ltr"
          className={field}
        />
        <Button
          block
          disabled={!title}
          onClick={async () => {
            await api(`/biz/${id}/services`, {
              method: 'POST',
              body: { title, priceFrom: price ? Number(price) : undefined },
            });
            setTitle('');
            setPrice('');
            void reload();
          }}
        >
          اضافه کن
        </Button>
      </Card>
    </div>
  );
}

function Events({ id, categoryId }: { id: string; categoryId: string | null }) {
  const { data, reload } = useApi<Ev[]>(`/biz/${id}/events`);
  const cats = useApi<Array<{ id: string; name: string }>>('/categories');
  const [title, setTitle] = useState('');
  const [when, setWhen] = useState('');
  const [cat, setCat] = useState(categoryId);
  const toast = useToast();
  const STATUS: Record<string, string> = {
    PENDING: '⏳ در انتظار تأیید',
    PUBLISHED: '✅ منتشر شده',
    DRAFT: '📝 پیش‌نویس',
    CANCELLED: '✖ لغو شده',
  };
  return (
    <div className="space-y-3">
      {data?.map((e) => (
        <Card key={e.id} className="flex items-center justify-between p-4">
          <div>
            <p className="font-bold">{e.title}</p>
            <p className="text-xs text-text-muted">
              {jWhen(e.startsAt)} · {STATUS[e.status]}
            </p>
          </div>
          {e.status !== 'CANCELLED' && (
            <button
              className="min-h-touch text-sm text-text-muted"
              onClick={async () => {
                await api(`/biz/${id}/events/${e.id}`, { method: 'DELETE' });
                void reload();
              }}
            >
              لغو
            </button>
          )}
        </Card>
      ))}
      <Card className="space-y-2 p-4">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="عنوان رویداد"
          className={field}
        />
        <input
          type="datetime-local"
          value={when}
          onChange={(e) => setWhen(e.target.value)}
          className={field}
          aria-label="زمان شروع (به وقت تهران)"
        />
        <div className="flex flex-wrap gap-2">
          {cats.data?.map((c) => (
            <Chip key={c.id} active={cat === c.id} onClick={() => setCat(c.id)}>
              {c.name}
            </Chip>
          ))}
        </div>
        <Button
          block
          disabled={!title || !when || !cat}
          onClick={async () => {
            try {
              await api(`/biz/${id}/events`, {
                method: 'POST',
                body: {
                  title,
                  categoryId: cat,
                  startsAt: new Date(`${when}:00+03:30`).toISOString(),
                },
              });
              setTitle('');
              setWhen('');
              void reload();
              toast('ثبت شد؛ بعد از تأیید نمایش داده می‌شه');
            } catch {
              toast('ثبت نشد');
            }
          }}
        >
          ثبت رویداد
        </Button>
        <p className="text-xs text-text-muted">
          رویدادهای جدید تا تأیید تیم VYBE نمایش داده نمی‌شن.
        </p>
      </Card>
    </div>
  );
}

function Photos({ biz, onChange }: { biz: Biz; onChange: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const upload = async (file: File, cover: boolean) => {
    setBusy(true);
    try {
      const type = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
        ? file.type
        : 'image/jpeg';
      const up = await api<{ url: string; key: string; headers: Record<string, string> }>(
        '/media/uploads',
        { method: 'POST', body: { contentType: type } },
      );
      await fetch(up.url.replace(/^https?:\/\/[^/]+/, ''), {
        method: 'PUT',
        headers: up.headers,
        body: file,
      });
      await api(`/biz/${biz.id}/media`, {
        method: 'POST',
        body: { key: up.key, setAsCover: cover },
      });
      onChange();
    } catch (e) {
      toast(
        (e as { code?: string }).code === 'GALLERY_LIMIT' ? 'سقف عکس‌های پلنت پر شده' : 'آپلود نشد',
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-3">
      <p className="text-sm text-text-muted">
        عکس واقعی از آدم‌ها در حال تجربه، بهتر از عکس خالیِ فضا جواب می‌ده.
      </p>
      <div className="grid grid-cols-3 gap-2">
        {biz.gallery.map((m) => (
          <div key={m.id} className="relative aspect-square overflow-hidden rounded-card">
            <Cover src={m.url} seed={m.id} alt="" sizes="200px" />
            <button
              className="absolute end-1 top-1 min-h-touch min-w-touch rounded-full bg-black/50 text-white"
              aria-label="حذف"
              onClick={async () => {
                await api(`/biz/${biz.id}/media/${m.id}`, { method: 'DELETE' });
                onChange();
              }}
            >
              ✕
            </button>
          </div>
        ))}
      </div>
      {(['کاور', 'گالری'] as const).map((label, i) => (
        <label
          key={label}
          className={cx(
            'flex min-h-touch cursor-pointer items-center justify-center rounded-button border border-dashed border-border',
            busy && 'opacity-50',
          )}
        >
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={busy}
            onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], i === 0)}
          />
          {busy ? 'در حال آپلود…' : `+ عکس ${label}`}
        </label>
      ))}
    </div>
  );
}

function Qr({ biz }: { biz: Biz }) {
  const [png, setPng] = useState<string | null>(null);
  useEffect(() => {
    void apiBlobUrl(`/biz/${biz.id}/qr`).then(setPng);
  }, [biz.id]);
  const download = async (fmt: 'png' | 'pdf') => {
    const url = await apiBlobUrl(`/biz/${biz.id}/qr?format=${fmt}`);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vybe-qr.${fmt}`;
    a.click();
  };
  return (
    <div className="space-y-3">
      <p className="text-sm text-text-muted">
        این QR رو چاپ کن و بذار جلوی چشم مشتری‌ها. هر اسکن = یه مهر تو پاسپورتشون (و یه چک‌این تو
        آمار تو).
      </p>
      {biz.status !== 'APPROVED' && (
        <p className="rounded-card border border-dashed border-border p-3 text-sm">
          QR بعد از تأیید صفحه کار می‌کنه.
        </p>
      )}
      <div className="mx-auto w-64 overflow-hidden rounded-card">
        {png ? (
          // eslint-disable-next-line @next/next/no-img-element -- blob: URL, not optimizable
          <img src={png} alt="پوستر QR" className="w-full" />
        ) : (
          <Skeleton className="aspect-[1240/1748]" />
        )}
      </div>
      <div className="flex gap-2">
        <Button className="flex-1" onClick={() => download('png')}>
          دانلود PNG
        </Button>
        <Button variant="secondary" className="flex-1" onClick={() => download('pdf')}>
          PDF برای چاپ
        </Button>
      </div>
      <p className="break-all text-center text-xs text-text-muted" dir="ltr">
        {biz.checkInUrl}
      </p>
    </div>
  );
}

export default function BizDashboard() {
  const { id } = useParams<{ id: string }>();
  const { data: biz, reload } = useApi<Biz & { categoryId: string }>(`/biz/${id}`);
  const [tab, setTab] = useState<'dash' | 'profile' | 'services' | 'events' | 'photos' | 'qr'>(
    'dash',
  );
  if (!biz) return <Skeleton className="h-64" />;
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="size-16 overflow-hidden rounded-card">
          <Cover src={biz.coverUrl} seed={biz.id} icon={biz.category.icon} alt="" sizes="64px" />
        </div>
        <div>
          <h1 className="text-2xl font-black">{biz.name}</h1>
          <p className="text-sm text-text-muted">
            {biz.status === 'APPROVED'
              ? '✅ فعال'
              : biz.status === 'PENDING'
                ? '⏳ در انتظار تأیید'
                : biz.status}
          </p>
        </div>
      </div>
      <div className="-mx-4 overflow-x-auto px-4">
        <Tabs
          className="min-w-[560px]"
          value={tab}
          onChange={setTab}
          items={[
            { value: 'dash', label: 'آمار' },
            { value: 'profile', label: 'پروفایل' },
            { value: 'services', label: 'خدمات' },
            { value: 'events', label: 'رویدادها' },
            { value: 'photos', label: 'عکس‌ها' },
            { value: 'qr', label: 'QR' },
          ]}
        />
      </div>
      {tab === 'dash' && <Dashboard id={biz.id} />}
      {tab === 'profile' && <Profile biz={biz} onSaved={reload} />}
      {tab === 'services' && <Services id={biz.id} />}
      {tab === 'events' && <Events id={biz.id} categoryId={biz.categoryId} />}
      {tab === 'photos' && <Photos biz={biz} onChange={reload} />}
      {tab === 'qr' && <Qr biz={biz} />}
    </div>
  );
}
