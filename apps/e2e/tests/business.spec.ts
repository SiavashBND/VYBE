import { expect, test } from '@playwright/test';
import { ADMIN_PHONE, loginUi, uniquePhone } from './helpers';

/** Business onboarding → admin approval → page goes live (BUILD_SPEC Part 7). */
test('business onboarding and admin approval', async ({ page, browser }) => {
  const name = `کافه تست ${Date.now() % 100000}`;
  await page.goto('/biz');
  await page.getByRole('button', { name: 'ورود' }).click();
  await loginUi(page, uniquePhone());
  await page.goto('/biz');

  await page.getByPlaceholder('اسم کسب‌وکار').fill(name);
  await page.getByRole('button', { name: /غذا و کافه/ }).click();
  await page.getByRole('button', { name: 'تهران' }).click();
  await page.getByRole('button', { name: 'بساز' }).click();
  await expect(page.getByRole('heading', { name })).toBeVisible();
  await expect(page.getByText('⏳ در انتظار تأیید')).toBeVisible();

  // Add a service and an event (event waits for approval).
  await page.getByRole('tab', { name: 'خدمات' }).click();
  await page.getByPlaceholder('اسم خدمت (مثلاً کلاس مقدماتی)').fill('برانچ');
  await page.getByRole('button', { name: 'اضافه کن' }).click();
  await expect(page.getByText('برانچ')).toBeVisible();

  // Admin approves from the queue (separate session).
  const adminCtx = await browser.newContext();
  const adminPage = await adminCtx.newPage();
  await adminPage.goto('/login?next=/admin/businesses');
  await loginUi(adminPage, ADMIN_PHONE);
  await adminPage.goto('/admin/businesses');
  const row = adminPage.getByRole('row', { name: new RegExp(name) });
  await row.getByRole('button', { name: 'تأیید + شریک مؤسس' }).click();
  await expect(row).toBeHidden();
  await adminCtx.close();

  // Page is live, founding partner gets Business Plus.
  await page.reload();
  await expect(page.getByText('✅ فعال')).toBeVisible();
  await expect(page.getByText('شریک مؤسس 🌱')).toBeVisible();
  // QR is downloadable.
  await page.getByRole('tab', { name: 'QR' }).click();
  await expect(page.getByAltText('پوستر QR')).toBeVisible();
});
