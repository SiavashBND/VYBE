import { expect, test } from '@playwright/test';
import { apiLogin, ADMIN_PHONE } from './helpers';

/** A6 acceptance: toggling a flag changes behavior without a deploy. */
test('feature flag toggle hides the quick filter live', async ({ page, request }) => {
  const token = await apiLogin(request, ADMIN_PHONE);
  const headers = { authorization: `Bearer ${token}` };
  try {
    await request.put('/api/v1/admin/flags/discover.now', { headers, data: { enabled: false } });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'امشب چی؟', exact: true })).toBeVisible();
    await expect(page.getByText('الان چی کار کنم؟')).toBeHidden();

    await request.put('/api/v1/admin/flags/discover.now', {
      headers,
      data: { enabled: true, rollout: 100 },
    });
    await expect(async () => {
      await page.reload();
      await expect(page.getByText('الان چی کار کنم؟')).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout: 15_000 });
  } finally {
    await request.put('/api/v1/admin/flags/discover.now', {
      headers,
      data: { enabled: true, rollout: 100 },
    });
  }
});
