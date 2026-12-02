'use client';
import { cx, useToast } from '@vybe/ui';
import { AdminTable } from '@/components/AdminTable';
import { api } from '@/lib/api';
import { useApi } from '@/lib/use-api';

interface Flag {
  id: string;
  key: string;
  description: string | null;
  enabled: boolean;
  rollout: number;
  cities: string[];
  tiers: string[];
}

export default function AdminFlags() {
  const toast = useToast();
  const { data, reload } = useApi<Array<Omit<Flag, 'id'>>>('/admin/flags');
  const rows = data?.map((f) => ({ ...f, id: f.key }));
  const save = async (key: string, body: Partial<Flag>) => {
    await api(`/admin/flags/${encodeURIComponent(key)}`, { method: 'PUT', body });
    toast('اعمال شد — بدون دیپلوی', { tone: 'success' });
    void reload();
  };
  const list = (v: string) =>
    v
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);
  return (
    <AdminTable
      rows={rows}
      cols={[
        [
          'فلگ',
          (f) => (
            <div>
              <p dir="ltr" className="text-start font-mono text-xs">
                {f.key}
              </p>
              <p className="text-text-muted">{f.description}</p>
            </div>
          ),
        ],
        [
          'روشن',
          (f) => (
            <button
              role="switch"
              aria-checked={f.enabled}
              aria-label={f.key}
              onClick={() =>
                save(f.key, {
                  enabled: !f.enabled,
                  rollout: f.enabled ? f.rollout : Math.max(f.rollout, 100),
                })
              }
              className={cx(
                'relative h-7 w-12 rounded-full transition-colors',
                f.enabled ? 'bg-success' : 'bg-surface-raised',
              )}
            >
              <span
                className={cx(
                  'absolute top-1 size-5 rounded-full bg-white transition-all',
                  f.enabled ? 'start-6' : 'start-1',
                )}
              />
            </button>
          ),
        ],
        [
          'درصد',
          (f) => (
            <input
              type="number"
              min={0}
              max={100}
              defaultValue={f.rollout}
              onBlur={(e) =>
                Number(e.target.value) !== f.rollout &&
                save(f.key, { rollout: Number(e.target.value) })
              }
              className="min-h-touch w-20 rounded-button bg-surface-raised px-2"
              aria-label="درصد کاربرها"
            />
          ),
        ],
        [
          'شهرها',
          (f) => (
            <input
              dir="ltr"
              defaultValue={f.cities.join(',')}
              placeholder="همه"
              onBlur={(e) => save(f.key, { cities: list(e.target.value) })}
              className="min-h-touch w-28 rounded-button bg-surface-raised px-2"
              aria-label="شهرها"
            />
          ),
        ],
        [
          'پلن',
          (f) => (
            <input
              dir="ltr"
              defaultValue={f.tiers.join(',')}
              placeholder="همه"
              onBlur={(e) => save(f.key, { tiers: list(e.target.value) })}
              className="min-h-touch w-28 rounded-button bg-surface-raised px-2"
              aria-label="پلن‌ها"
            />
          ),
        ],
      ]}
    />
  );
}
