import { loadConfig } from './config';

describe('loadConfig', () => {
  const valid = {
    DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
    REDIS_URL: 'redis://localhost:6379',
  };

  it('applies defaults', () => {
    const config = loadConfig(valid);
    expect(config.API_PORT).toBe(4000);
    expect(config.NODE_ENV).toBe('development');
  });

  it('fails fast on missing required vars', () => {
    expect(() => loadConfig({})).toThrow(/DATABASE_URL/);
  });
});
