'use client';
import { Button, Chip, Tabs, useToast } from '@vybe/ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/Header';
import { RequireLogin } from '@/components/RequireLogin';
import { api, HttpError } from '@/lib/api';
import { useAuth, type Me } from '@/lib/auth';
import { useFlag } from '@/lib/flags';
import { useApi } from '@/lib/use-api';

interface City {
  id: string;
  name: string;
}

function Settings() {
  const { me, setMe, logout } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const cities = useApi<City[]>('/cities');
  const bizEnabled = useFlag('biz.panel');
  const publicProfile = useFlag('users.public_profile');
  const [name, setName] = useState(me?.name ?? '');
  const [username, setUsername] = useState(me?.username ?? '');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setName(me?.name ?? '');
    setUsername(me?.username ?? '');
  }, [me?.name, me?.username]);

  const patch = async (body: Record<string, unknown>) => {
    setBusy(true);
    try {
      setMe(await api<Me>('/me', { method: 'PATCH', body }));
      toast('ذخیره شد', { tone: 'success' });
    } catch (e) {
      toast(
        (e as HttpError).code === 'USERNAME_TAKEN' ? 'این نام کاربری قبلاً گرفته شده' : 'ذخیره نشد',
      );
    } finally {
      setBusy(false);
    }
  };

  if (!me) return null;
  return (
    <div className="space-y-6">
      <section className="space-y-3 rounded-card bg-surface p-4">
        <label className="block">
          <span className="mb-1 block text-sm text-text-muted">اسم</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="min-h-touch w-full rounded-button bg-surface-raised px-3 outline-none"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm text-text-muted">
            نام کاربری (برای پروفایل عمومی)
          </span>
          <input
            dir="ltr"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="min-h-touch w-full rounded-button bg-surface-raised px-3 outline-none"
            placeholder="sara.tehran"
          />
        </label>
        <Button
          block
          loading={busy}
          onClick={() => patch({ name: name || undefined, username: username || undefined })}
        >
          ذخیره
        </Button>
        {publicProfile && me.username && me.visibility === 'PUBLIC' && (
          <Link className="block text-center text-sm underline" href={`/u/${me.username}`}>
            دیدن پروفایل عمومی
          </Link>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="font-black">شهر</h2>
        <div className="flex flex-wrap gap-2">
          {cities.data?.map((c) => (
            <Chip key={c.id} active={me.city?.id === c.id} onClick={() => patch({ cityId: c.id })}>
              {c.name}
            </Chip>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="font-black">کی پاسپورتم رو ببینه؟</h2>
        <Tabs
          value={me.visibility}
          onChange={(v) => patch({ visibility: v })}
          items={[
            { value: 'PUBLIC', label: 'همه' },
            { value: 'PRIVATE', label: 'فقط خودم' },
          ]}
        />
      </section>

      {bizEnabled && (
        <Link
          href="/biz"
          className="flex min-h-touch items-center justify-between rounded-card bg-surface p-4"
        >
          <span className="font-bold">
            {me.role === 'USER' ? 'کسب‌وکار داری؟ صفحه‌ش رو رایگان بساز' : 'پنل کسب‌وکار'}
          </span>
          <span aria-hidden>←</span>
        </Link>
      )}
      {me.role === 'ADMIN' && (
        <Link
          href="/admin"
          className="flex min-h-touch items-center justify-between rounded-card bg-surface p-4"
        >
          <span className="font-bold">پنل مدیریت</span>
          <span aria-hidden>←</span>
        </Link>
      )}

      <Button
        variant="danger"
        block
        onClick={async () => {
          await logout();
          router.replace('/');
        }}
      >
        خروج
      </Button>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <div>
      <PageHeader title="پروفایل" />
      <RequireLogin
        icon="👤"
        title="هنوز وارد نشدی"
        body="با شماره موبایل وارد شو؛ کمتر از یه دقیقه طول می‌کشه."
      >
        <Settings />
      </RequireLogin>
    </div>
  );
}
