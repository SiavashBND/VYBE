'use client';
import { normalizeIranPhone, toEnDigits } from '@vybe/shared';
import { Button, faNum } from '@vybe/ui';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { api, HttpError } from '@/lib/api';
import { useAuth } from '@/lib/auth';

const MESSAGES: Record<string, string> = {
  INVALID_PHONE: 'شماره موبایل درست نیست',
  OTP_RATE_LIMITED: 'یه کم صبر کن و دوباره امتحان کن',
  INVALID_CODE: 'کد اشتباهه',
  CODE_EXPIRED: 'کد منقضی شده، دوباره بگیر',
  TOO_MANY_ATTEMPTS: 'تلاش زیاد شد؛ یه کد جدید بگیر',
};

function Login() {
  const { requestCode, verify, me, ready } = useAuth();
  const router = useRouter();
  const next = useSearchParams().get('next') ?? '/';
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (ready && me && step === 'phone') router.replace(next);
  }, [ready, me, step, next, router]);
  useEffect(() => {
    if (!wait) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const normalized = normalizeIranPhone(phone);
  const send = async () => {
    if (!normalized) return setError(MESSAGES.INVALID_PHONE!);
    setBusy(true);
    setError(null);
    try {
      await requestCode(normalized);
      setStep('code');
      setWait(60);
      setTimeout(() => codeRef.current?.focus(), 50);
      // Dev only: the API exposes the console SMS inbox (404 in production).
      api<{ code: string }>(`/dev/sms?phone=${normalized}`)
        .then((r) => setDevCode(r.code))
        .catch(() => undefined);
      // Auto-read the code on supporting Android browsers.
      const otpApi = (
        navigator as Navigator & {
          credentials?: { get(o: unknown): Promise<{ code?: string } | null> };
        }
      ).credentials;
      if ('OTPCredential' in window && otpApi) {
        otpApi
          .get({ otp: { transport: ['sms'] } })
          .then((c) => c?.code && setCode(c.code))
          .catch(() => undefined);
      }
    } catch (e) {
      setError(MESSAGES[(e as HttpError).code] ?? 'یه مشکلی پیش اومد');
    } finally {
      setBusy(false);
    }
  };

  const submit = async (value = code) => {
    if (!normalized || toEnDigits(value).length !== 5) return;
    setBusy(true);
    setError(null);
    try {
      const { isNew, me: user } = await verify(normalized, toEnDigits(value));
      router.replace(
        isNew || !user.onboarded ? `/onboarding?next=${encodeURIComponent(next)}` : next,
      );
    } catch (e) {
      setError(MESSAGES[(e as HttpError).code] ?? 'یه مشکلی پیش اومد');
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex-1 space-y-2 pt-10">
        <p className="text-5xl font-black tracking-tight text-accent-from">VYBE</p>
        <h1 className="text-3xl font-black">{step === 'phone' ? 'بزن بریم!' : 'کد رو بزن'}</h1>
        <p className="text-text-muted">
          {step === 'phone'
            ? 'فقط شماره موبایلت رو می‌خوایم. رمز نمی‌خواد.'
            : `یه کد ۵ رقمی به ${faNum(normalized ?? '')} فرستادیم.`}
        </p>
      </div>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void (step === 'phone' ? send() : submit());
        }}
      >
        {step === 'phone' ? (
          <label className="block">
            <span className="sr-only">شماره موبایل</span>
            <input
              dir="ltr"
              inputMode="tel"
              autoComplete="tel"
              placeholder="۰۹۱۲ ۳۴۵ ۶۷۸۹"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="min-h-[56px] w-full rounded-button bg-surface px-4 text-center text-xl tracking-widest outline-none focus:ring-2 focus:ring-accent-from"
            />
          </label>
        ) : (
          <label className="block">
            <span className="sr-only">کد تأیید</span>
            <input
              ref={codeRef}
              dir="ltr"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={5}
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                if (toEnDigits(e.target.value).length === 5) void submit(e.target.value);
              }}
              className="min-h-[56px] w-full rounded-button bg-surface px-4 text-center text-3xl tracking-[0.6em] outline-none focus:ring-2 focus:ring-accent-from"
            />
          </label>
        )}
        {error && (
          <p role="alert" className="text-center text-sm text-accent-from">
            {error}
          </p>
        )}
        {devCode && step === 'code' && (
          <p className="text-center text-xs text-text-muted">
            محیط توسعه · کد پیامک:{' '}
            <button
              type="button"
              className="font-bold underline"
              onClick={() => {
                setCode(devCode);
                void submit(devCode);
              }}
            >
              {faNum(devCode)}
            </button>
          </p>
        )}
        <Button type="submit" size="lg" block loading={busy}>
          {step === 'phone' ? 'کد رو بفرست' : 'ورود'}
        </Button>
        {step === 'code' && (
          <div className="flex justify-between text-sm">
            <button
              type="button"
              className="min-h-touch text-text-muted"
              onClick={() => {
                setStep('phone');
                setCode('');
              }}
            >
              تغییر شماره
            </button>
            <button
              type="button"
              className="min-h-touch text-text-muted disabled:opacity-50"
              disabled={wait > 0}
              onClick={send}
            >
              {wait > 0 ? `ارسال دوباره تا ${faNum(wait)} ثانیه` : 'ارسال دوباره'}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <Login />
    </Suspense>
  );
}
