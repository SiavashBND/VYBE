'use client';
import { Button, Card, Chip, jDate, useToast } from '@vybe/ui';
import { useState } from 'react';
import { AdminTable } from '@/components/AdminTable';
import { api, HttpError } from '@/lib/api';
import { useApi } from '@/lib/use-api';

interface Row {
  id: string;
  placement: string;
  startsAt: string;
  endsAt: string;
  active: boolean;
  business: { name: string };
}
interface Biz {
  id: string;
  name: string;
  cityId: string;
}

export default function AdminCampaigns() {
  const toast = useToast();
  const { data, reload } = useApi<Row[]>('/admin/campaigns');
  const biz = useApi<Array<Biz & { city: { name: string } }>>('/admin/businesses?status=APPROVED');
  const [businessId, setBusinessId] = useState('');
  const [placement, setPlacement] = useState('home_featured');
  const [days, setDays] = useState(14);
  const b = biz.data?.find((x) => x.id === businessId);
  return (
    <div className="space-y-4">
      <p className="text-sm text-text-muted">
        جایگاه‌های پولی همیشه با برچسب «ویژه» نمایش داده می‌شن و ترتیب نتایج طبیعی رو تغییر نمی‌دن.
      </p>
      <Card className="flex flex-wrap items-center gap-2 p-3">
        <select
          value={businessId}
          onChange={(e) => setBusinessId(e.target.value)}
          className="min-h-touch rounded-button bg-surface-raised px-2"
          aria-label="کسب‌وکار"
        >
          <option value="">انتخاب کسب‌وکار…</option>
          {biz.data?.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
        {[
          ['home_featured', 'صفحه‌ی اول'],
          ['category_top', 'بالای دسته'],
        ].map(([k, v]) => (
          <Chip key={k} active={placement === k} onClick={() => setPlacement(k!)}>
            {v}
          </Chip>
        ))}
        <input
          type="number"
          min={1}
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="min-h-touch w-16 rounded-button bg-surface-raised px-2"
          aria-label="روز"
        />
        <Button
          disabled={!b}
          onClick={async () => {
            try {
              await api('/admin/campaigns', {
                method: 'POST',
                body: {
                  businessId,
                  placement,
                  cityId: b!.cityId,
                  startsAt: new Date().toISOString(),
                  endsAt: new Date(Date.now() + days * 86400_000).toISOString(),
                },
              });
              void reload();
            } catch (e) {
              toast(
                (e as HttpError).code === 'NO_FEATURED_SLOTS'
                  ? 'پلن این کسب‌وکار جایگاه ویژه نداره'
                  : 'ثبت نشد',
              );
            }
          }}
        >
          ثبت
        </Button>
      </Card>
      <AdminTable
        rows={data}
        cols={[
          ['کسب‌وکار', (r) => r.business.name],
          ['جایگاه', (r) => r.placement],
          ['از', (r) => jDate(r.startsAt)],
          ['تا', (r) => jDate(r.endsAt)],
          [
            '',
            (r) => (
              <Button
                size="sm"
                variant="secondary"
                onClick={async () => {
                  await api(`/admin/campaigns/${r.id}`, {
                    method: 'PATCH',
                    body: { active: !r.active },
                  });
                  void reload();
                }}
              >
                {r.active ? 'توقف' : 'ادامه'}
              </Button>
            ),
          ],
        ]}
      />
    </div>
  );
}
