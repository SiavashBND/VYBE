import { execSync } from 'node:child_process';

/** Applies migrations to the test database once per run. */
export default function globalSetup(): void {
  const url = process.env.TEST_DATABASE_URL ?? 'postgresql://vybe:vybe@localhost:5432/vybe_test';
  execSync('npx prisma migrate deploy', {
    env: { ...process.env, DATABASE_URL: url },
    stdio: 'ignore',
  });
}
