import { expect, test } from '@playwright/test';
import { apiLogin, ADMIN_PHONE, loginUi, uniquePhone } from './helpers';

/**
 * BUILD_SPEC Part 1 core loop:
 * sign up → find an activity → save it → add to my calendar → go (QR check-in) → log the experience (stamp)
 */
test('core loop', async ({ page, request }) => {
  const phone = uniquePhone();

  // Home loads with skeleton, then curated picks.
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'امشب چی؟', exact: true })).toBeVisible();
  await expect(page.getByText('امشب چی؟ انتخاب‌های ما')).toBeVisible();

  // Find: search for a place.
  await page.goto('/explore');
  await page.getByPlaceholder('کافه، بردگیم، یوگا…').fill('تاس');
  await page
    .getByRole('link', { name: /کافه تاس/ })
    .first()
    .click();
  await expect(page.getByRole('heading', { name: 'کافه تاس' })).toBeVisible();

  // Save as a guest → sign-up nudge → sign up.
  await page.getByRole('button', { name: 'ذخیره' }).first().click();
  await page.getByRole('button', { name: 'بزن بریم' }).click();
  await loginUi(page, phone, 'تست');
  await expect(page.getByRole('heading', { name: 'کافه تاس' })).toBeVisible();

  // Add to calendar.
  await page.getByRole('button', { name: 'بذار تو برنامه' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'بذار تو برنامه' }).click();
  await expect(page.getByText('رفت تو برنامه‌ت ✓')).toBeVisible();
  await page.goto('/plan');
  await page.getByRole('tab', { name: 'ذخیره‌ها' }).click();
  await expect(page.getByText('کافه تاس')).toBeVisible();

  // Go: scan the printed QR (token read via the owner's admin view).
  const admin = await apiLogin(request, ADMIN_PHONE);
  const list = await request.get('/api/v1/admin/businesses?status=APPROVED', {
    headers: { authorization: `Bearer ${admin}` },
  });
  const biz = ((await list.json()) as Array<{ id: string; slug: string }>).find(
    (b) => b.slug === 'dice-board-cafe',
  );
  const detail = await request.get(`/api/v1/biz/${biz?.id}`, {
    headers: { authorization: `Bearer ${admin}` },
  });
  const { checkInUrl } = (await detail.json()) as { checkInUrl: string };
  await page.goto(new URL(checkInUrl).pathname);
  await expect(page.getByText('مهرش خورد!')).toBeVisible();

  // Log the experience → stamp + share card.
  await expect(page.getByText('✓ چک‌این شد')).toBeVisible();
  await page.getByRole('radio', { name: '5 ستاره' }).click();
  await page.getByRole('button', { name: 'بزن تو پاسپورت' }).click();
  await expect(page.getByText('رفت تو پاسپورتت!')).toBeVisible();
  await expect(page.getByText('مهر تازه: قدم اول')).toBeVisible();
  await expect(page.getByAltText('کارت اشتراک‌گذاری')).toBeVisible();

  // Remember: it's in the passport.
  await page.goto('/passport');
  await expect(page.getByText('آلبوم مهرها')).toBeVisible();
  await expect(page.getByText('کافه تاس').first()).toBeVisible();
});
