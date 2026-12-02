'use client';
import { Button, Card, Chip, jDate, useToast } from '@vybe/ui';
import { useState } from 'react';
import { AdminTable } from '@/components/AdminTable';
import { api } from '@/lib/api';
import { useApi } from '@/lib/use-api';

interface Plan {
  id: string;
  subscriberType: string;
  tier: string;
  name: string;
  priceMonthly: number | null;
  entitlements: Array<{ id: string; key: string; value: unknown }>;
}
interface Sub {
  id: string;
  subscriberType: string;
  subscriberId: string;
  status: string;
  source: string;
  endsAt: string | null;
  plan: { tier: string };
}

export default function AdminPlans() {
  const toast = useToast();
  const plans = useApi<Plan[]>('/admin/plans');
  const subs = useApi<Sub[]>('/admin/subscriptions');
  const [form, setForm] = useState({
    subscriberType: 'BUSINESS',
    subscriberId: '',
    tier: 'PLUS',
    months: 3,
  });

  const setEnt = async (planId: string, key: string, raw: string) => {
    let value: unknown;
    try {
      value = JSON.parse(raw);
    } catch {
      value = raw;
    }
    await api(`/admin/plans/${planId}`, {
      method: 'PATCH',
      body: { entitlements: { [key]: value } },
    });
    toast('ذخیره شد — بلافاصله اعمال می‌شه', { tone: 'success' });
    void plans.reload();
  };

  return (
    <div className="space-y-6">
      <p className="text-sm text-text-muted">
        قیمت‌ها هنوز تصمیم‌گیری نشده (BUILD_SPEC Part 10). امکانات هر پلن از جدول entitlement خونده
        می‌شه.
      </p>
      <div className="grid gap-3 md:grid-cols-3">
        {plans.data?.map((p) => (
          <Card key={p.id} className="space-y-2 p-4">
            <p className="font-black">
              {p.name}{' '}
              <span className="text-xs text-text-muted" dir="ltr">
                {p.subscriberType}/{p.tier}
              </span>
            </p>
            {p.entitlements.map((e) => (
              <label key={e.id} className="flex items-center justify-between gap-2 text-sm">
                <span dir="ltr" className="font-mono text-xs">
                  {e.key}
                </span>
                <input
                  dir="ltr"
                  defaultValue={JSON.stringify(e.value)}
                  onBlur={(ev) =>
                    ev.target.value !== JSON.stringify(e.value) &&
                    setEnt(p.id, e.key, ev.target.value)
                  }
                  className="min-h-touch w-28 rounded-button bg-surface-raised px-2"
                />
              </label>
            ))}
          </Card>
        ))}
      </div>
      <section className="space-y-2">
        <h2 className="font-black">فعال‌سازی دستی اشتراک</h2>
        <Card className="flex flex-wrap items-center gap-2 p-3">
          {['USER', 'BUSINESS'].map((t) => (
            <Chip
              key={t}
              active={form.subscriberType === t}
              onClick={() => setForm({ ...form, subscriberType: t })}
            >
              {t === 'USER' ? 'کاربر' : 'کسب‌وکار'}
            </Chip>
          ))}
          <input
            dir="ltr"
            value={form.subscriberId}
            onChange={(e) => setForm({ ...form, subscriberId: e.target.value })}
            placeholder="subscriber id"
            className="min-h-touch w-56 rounded-button bg-surface-raised px-2"
          />
          {['FREE', 'PLUS', 'VIP'].map((t) => (
            <Chip key={t} active={form.tier === t} onClick={() => setForm({ ...form, tier: t })}>
              {t}
            </Chip>
          ))}
          <input
            type="number"
            min={1}
            max={36}
            value={form.months}
            onChange={(e) => setForm({ ...form, months: Number(e.target.value) })}
            className="min-h-touch w-16 rounded-button bg-surface-raised px-2"
            aria-label="ماه"
          />
          <Button
            disabled={!form.subscriberId}
            onClick={async () => {
              await api('/admin/subscriptions', { method: 'POST', body: form });
              void subs.reload();
              toast('فعال شد', { tone: 'success' });
            }}
          >
            فعال کن
          </Button>
        </Card>
        <AdminTable
          rows={subs.data}
          cols={[
            ['نوع', (s) => s.subscriberType],
            [
              'id',
              (s) => (
                <span dir="ltr" className="font-mono text-xs">
                  {s.subscriberId}
                </span>
              ),
            ],
            ['پلن', (s) => s.plan.tier],
            ['منبع', (s) => s.source],
            ['وضعیت', (s) => s.status],
            ['تا', (s) => (s.endsAt ? jDate(s.endsAt) : '—')],
            [
              '',
              (s) =>
                s.status === 'ACTIVE' && (
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={async () => {
                      await api(`/admin/subscriptions/${s.id}/cancel`, { method: 'POST' });
                      void subs.reload();
                    }}
                  >
                    لغو
                  </Button>
                ),
            ],
          ]}
        />
      </section>
    </div>
  );
}
