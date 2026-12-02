import { ConsoleSmsProvider } from './console-sms.provider';
import { KavenegarSmsProvider } from './kavenegar-sms.provider';
import { createSmsAdapter } from '../adapters.module';
import { loadConfig } from '../../config';

const base = { DATABASE_URL: 'postgresql://u:p@h:5432/d', REDIS_URL: 'redis://h:6379' };

describe('SMS adapter', () => {
  it('console provider keeps the latest code', async () => {
    const sms = new ConsoleSmsProvider();
    await sms.sendOtp('09120000000', '12345');
    expect(sms.latest('09120000000')?.code).toBe('12345');
  });

  it('kavenegar provider calls the lookup API', async () => {
    const fetchFn = jest.fn().mockResolvedValue({ ok: true });
    await new KavenegarSmsProvider('KEY', 'tpl', fetchFn).sendOtp('0912', '999');
    const url = String(fetchFn.mock.calls[0][0]);
    expect(url).toContain('/v1/KEY/verify/lookup.json');
    expect(url).toContain('token=999');
  });

  it('kavenegar provider throws on HTTP errors', async () => {
    const fetchFn = jest.fn().mockResolvedValue({ ok: false, status: 418 });
    await expect(new KavenegarSmsProvider('K', 't', fetchFn).sendOtp('1', '2')).rejects.toThrow(
      /418/,
    );
  });

  it('switches provider via env', () => {
    expect(createSmsAdapter(loadConfig(base))).toBeInstanceOf(ConsoleSmsProvider);
    expect(
      createSmsAdapter(loadConfig({ ...base, SMS_PROVIDER: 'kavenegar', KAVENEGAR_API_KEY: 'k' })),
    ).toBeInstanceOf(KavenegarSmsProvider);
  });
});
