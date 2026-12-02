import type { FeatureFlag } from '@prisma/client';
import { FlagsService } from './flags.service';

const flag = (over: Partial<FeatureFlag> = {}): FeatureFlag => ({
  key: 'x',
  description: null,
  enabled: true,
  rollout: 100,
  cities: [],
  tiers: [],
  updatedAt: new Date(),
  ...over,
});

describe('FlagsService.evaluate', () => {
  it('is off when missing or disabled', () => {
    expect(FlagsService.evaluate(undefined, {})).toBe(false);
    expect(FlagsService.evaluate(flag({ enabled: false }), {})).toBe(false);
  });

  it('targets cities and tiers', () => {
    const f = flag({ cities: ['tehran'], tiers: ['PLUS', 'VIP'] });
    expect(FlagsService.evaluate(f, { city: 'tehran', tier: 'PLUS' })).toBe(true);
    expect(FlagsService.evaluate(f, { city: 'shiraz', tier: 'PLUS' })).toBe(false);
    expect(FlagsService.evaluate(f, { city: 'tehran' })).toBe(false); // FREE by default
  });

  it('rolls out to a stable percentage of users', () => {
    const f = flag({ rollout: 30 });
    const on = Array.from({ length: 2000 }, (_, i) =>
      FlagsService.evaluate(f, { userId: `u${i}` }),
    );
    const ratio = on.filter(Boolean).length / on.length;
    expect(ratio).toBeGreaterThan(0.25);
    expect(ratio).toBeLessThan(0.35);
    // Stable for the same user.
    expect(FlagsService.evaluate(f, { userId: 'u7' })).toBe(
      FlagsService.evaluate(f, { userId: 'u7' }),
    );
    // Partial rollout without any id → off.
    expect(FlagsService.evaluate(f, {})).toBe(false);
  });
});
