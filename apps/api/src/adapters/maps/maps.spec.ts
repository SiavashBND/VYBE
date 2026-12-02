import { FakeMapsProvider } from './fake-maps.provider';
import { NeshanMapsProvider } from './neshan-maps.provider';
import { createMapsAdapter } from '../adapters.module';
import { loadConfig } from '../../config';

const base = { DATABASE_URL: 'postgresql://u:p@h:5432/d', REDIS_URL: 'redis://h:6379' };

describe('Maps adapter', () => {
  it('neshan geocode maps x/y to lng/lat', async () => {
    const fetchFn = jest
      .fn()
      .mockResolvedValue({ ok: true, json: async () => ({ location: { x: 51.4, y: 35.7 } }) });
    const maps = new NeshanMapsProvider('K', undefined, fetchFn);
    await expect(maps.geocode('تهران')).resolves.toEqual({ lat: 35.7, lng: 51.4 });
    expect(fetchFn.mock.calls[0][1].headers['Api-Key']).toBe('K');
  });

  it('neshan returns null on errors', async () => {
    const fetchFn = jest.fn().mockResolvedValue({ ok: false });
    await expect(
      new NeshanMapsProvider('K', undefined, fetchFn).reverseGeocode({ lat: 1, lng: 2 }),
    ).resolves.toBeNull();
  });

  it('switches provider via env', () => {
    expect(createMapsAdapter(loadConfig(base))).toBeInstanceOf(FakeMapsProvider);
    expect(
      createMapsAdapter(loadConfig({ ...base, MAPS_PROVIDER: 'neshan', NESHAN_API_KEY: 'k' })),
    ).toBeInstanceOf(NeshanMapsProvider);
  });
});
