import { expect, type APIRequestContext, type Page } from '@playwright/test';

export const uniquePhone = () => `0912${String(Date.now()).slice(-7)}`;

/** Logs in through the real UI (OTP read from the dev SMS inbox). */
export async function loginUi(page: Page, phone: string, name?: string) {
  await page.fill('input[autocomplete=tel]', phone);
  await page.getByRole('button', { name: 'کد رو بفرست' }).click();
  const code = await devCode(page.request, phone);
  await page.fill('input[autocomplete=one-time-code]', code);
  await page.waitForURL((u) => !u.pathname.startsWith('/login'));
  if (page.url().includes('/onboarding')) {
    if (name) await page.fill('input[placeholder="اسمت"]', name);
    await page.getByRole('button', { name: 'رد شو' }).click();
  }
}

export async function devCode(request: APIRequestContext, phone: string): Promise<string> {
  let code = '';
  await expect(async () => {
    const res = await request.get(`/api/v1/dev/sms?phone=${phone}`);
    expect(res.ok()).toBeTruthy();
    code = ((await res.json()) as { code: string }).code;
  }).toPass({ timeout: 5000 });
  return code;
}

/** API login (for admin setup steps). Returns an access token. */
export async function apiLogin(request: APIRequestContext, phone: string): Promise<string> {
  await request.post('/api/v1/auth/otp/request', { data: { phone } });
  const code = await devCode(request, phone);
  const res = await request.post('/api/v1/auth/otp/verify', { data: { phone, code } });
  expect(res.ok()).toBeTruthy();
  return ((await res.json()) as { accessToken: string }).accessToken;
}

export const ADMIN_PHONE = '09120000000';
