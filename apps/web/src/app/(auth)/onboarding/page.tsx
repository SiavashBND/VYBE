'use client';
import { Button, Chip } from '@vybe/ui';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth, type Me } from '@/lib/auth';
import { useApi } from '@/lib/use-api';

interface Interest {
  id: string;
  name: string;
}
interface City {
  id: string;
  slug: string;
  name: string;
}

/** Max 3 steps, skippable: name → interests → city. */
function Onboarding() {
  const { me, setMe } = useAuth();
  const router = useRouter();
  const next = useSearchParams().get('next') ?? '/';
  const interests = useApi<Interest[]>('/interests');
  const cities = useApi<City[]>('/cities');
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [cityId, setCityId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (cities.data?.length === 1 && !cityId) setCityId(cities.data[0]!.id);
  }, [cities.data, cityId]);

  const finish = async () => {
    setBusy(true);
    try {
      if (picked.size)
        await api('/me/interests', { method: 'PUT', body: { interestIds: [...picked] } });
      const updated = await api<Me>('/me', {
        method: 'PATCH',
        body: { ...(name ? { name } : {}), ...(cityId ? { cityId } : {}) },
      });
      setMe(updated);
    } finally {
      router.replace(next);
    }
  };

  const steps = [
    <div key="name" className="space-y-3">
      <h1 className="text-3xl font-black">خوش اومدی! 👋</h1>
      <p className="text-text-muted">چی صدات کنیم؟</p>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="اسمت"
        className="min-h-[56px] w-full rounded-button bg-surface px-4 text-lg outline-none"
        maxLength={60}
      />
    </div>,
    <div key="interests" className="space-y-3">
      <h1 className="text-3xl font-black">به چی حال می‌کنی؟</h1>
      <p className="text-text-muted">چندتا انتخاب کن که پیشنهادها به دلت بشینه.</p>
      <div className="flex flex-wrap gap-2">
        {interests.data?.map((i) => (
          <Chip
            key={i.id}
            active={picked.has(i.id)}
            onClick={() => {
              const n = new Set(picked);
              if (n.has(i.id)) n.delete(i.id);
              else n.add(i.id);
              setPicked(n);
            }}
          >
            {i.name}
          </Chip>
        ))}
      </div>
    </div>,
    <div key="city" className="space-y-3">
      <h1 className="text-3xl font-black">کجایی؟</h1>
      <p className="text-text-muted">فعلاً این شهرها رو داریم؛ بقیه به‌زودی.</p>
      <div className="flex flex-wrap gap-2">
        {cities.data?.map((c) => (
          <Chip key={c.id} active={cityId === c.id} onClick={() => setCityId(c.id)}>
            {c.name}
          </Chip>
        ))}
      </div>
    </div>,
  ];

  return (
    <div className="flex flex-1 flex-col">
      <div className="mb-6 flex gap-1" aria-label={`مرحله‌ی ${step + 1} از ۳`}>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={`h-1 flex-1 rounded-full ${i <= step ? 'bg-accent' : 'bg-surface'}`}
          />
        ))}
      </div>
      <div className="flex-1 animate-rise" key={step}>
        {steps[step]}
      </div>
      <div className="space-y-2">
        <Button
          size="lg"
          block
          loading={busy}
          onClick={() => (step < 2 ? setStep(step + 1) : finish())}
        >
          {step < 2 ? 'بعدی' : 'تموم! بریم'}
        </Button>
        <Button variant="ghost" block onClick={finish}>
          {me?.name ? 'بعداً' : 'رد شو'}
        </Button>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense>
      <Onboarding />
    </Suspense>
  );
}
