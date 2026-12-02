import { defineConfig, devices } from '@playwright/test';

/**
 * E2E against a running stack (API + web + Postgres + Redis, demo seed).
 * CI boots it; locally: `make up && pnpm dev`, then `pnpm --filter e2e test`.
 */
export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000',
    locale: 'fa-IR',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'mobile', use: { ...devices['Pixel 7'] } }],
});
