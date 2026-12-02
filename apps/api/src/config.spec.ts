import { loadConfig } from './config';

describe('loadConfig', () => {
  const valid = {
    DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
    REDIS_URL: 'redis://localhost:6379',
  };

  it('applies defaults', () => {
    const config = loadConfig(valid);
    expect(config.API_PORT).toBe(4000);
    expect(config.SMS_PROVIDER).toBe('console');
    expect(config.QUEUE_WORKERS).toBe(true);
  });

  it('fails fast on missing required vars', () => {
    expect(() => loadConfig({})).toThrow(/DATABASE_URL/);
  });

  it('refuses dev providers and secrets in production', () => {
    expect(() => loadConfig({ ...valid, NODE_ENV: 'production' })).toThrow(/SMS_PROVIDER/);
  });

  it('requires vendor keys when a vendor provider is selected', () => {
    expect(() => loadConfig({ ...valid, SMS_PROVIDER: 'kavenegar' })).toThrow(/KAVENEGAR_API_KEY/);
  });
});
