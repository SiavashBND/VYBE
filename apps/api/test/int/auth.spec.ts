import { clearRateLimits, createHarness, Harness } from '../harness';
import { ConsoleSmsProvider } from '../../src/adapters/sms/console-sms.provider';
import { SMS_ADAPTER } from '../../src/adapters/sms/sms.adapter';
import { RedisService } from '../../src/infra/redis.service';

describe('Auth (B2)', () => {
  let h: Harness;
  let sms: ConsoleSmsProvider;
  const otp = (phone: string) => h.http.post('/api/v1/auth/otp/request').send({ phone });
  const verify = (phone: string, code: string) =>
    h.http.post('/api/v1/auth/otp/verify').send({ phone, code });

  beforeAll(async () => {
    h = await createHarness();
    sms = h.app.get(SMS_ADAPTER);
  });
  afterAll(() => h.close());
  beforeEach(async () => {
    await clearRateLimits(h.app);
  });

  it('rejects invalid phones', async () => {
    const res = await otp('12345').expect(400);
    expect(res.body.error.code).toBe('INVALID_PHONE');
  });

  it('rate limits: 1 request per minute per phone', async () => {
    await otp('09121234567').expect(200);
    const res = await otp('+989121234567').expect(429);
    expect(res.body.error.code).toBe('OTP_RATE_LIMITED');
  });

  it('rate limits: 5 per hour per phone', async () => {
    const redis = h.app.get(RedisService).client;
    for (let i = 0; i < 5; i++) {
      await otp('09121110000').expect(200);
      await redis.del(
        'otp:rl:phone:60:09121110000',
        'otp:rl:ip:60:::ffff:127.0.0.1',
        'otp:rl:ip:60:127.0.0.1',
        'otp:rl:ip:60:::1',
      );
    }
    await otp('09121110000').expect(429);
  });

  it('wrong code counts attempts and locks after 5', async () => {
    await otp('09122222222').expect(200);
    const good = sms.latest('09122222222')?.code ?? '';
    const wrong = good === '11111' ? '22222' : '11111';
    const r1 = await verify('09122222222', wrong).expect(400);
    expect(r1.body.error).toMatchObject({ code: 'INVALID_CODE', details: { attemptsLeft: 4 } });
    for (let i = 0; i < 4; i++) await verify('09122222222', wrong).expect(400);
    const locked = await verify('09122222222', good).expect(400);
    expect(locked.body.error.code).toBe('TOO_MANY_ATTEMPTS');
  });

  it('expired codes are refused', async () => {
    await otp('09123333333').expect(200);
    await h.prisma.otpCode.updateMany({
      where: { phone: '09123333333' },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    const res = await verify('09123333333', sms.latest('09123333333')?.code ?? '').expect(400);
    expect(res.body.error.code).toBe('CODE_EXPIRED');
  });

  it('verifies (Persian digits OK), creates the user once, and the code is single-use', async () => {
    await otp('09124444444').expect(200);
    const code = sms.latest('09124444444')?.code ?? '';
    const fa = code.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d);
    const res = await verify('09124444444', fa).expect(200);
    expect(res.body).toMatchObject({
      isNew: true,
      user: { phone: '09124444444', onboarded: false },
    });
    expect(res.headers['set-cookie']?.[0]).toMatch(/vybe_rt=.*HttpOnly/);
    await verify('09124444444', code).expect(400);
    await h.http
      .get('/api/v1/me')
      .set('authorization', `Bearer ${res.body.accessToken}`)
      .expect(200);
  });

  it('rotates refresh tokens and revokes the family on reuse', async () => {
    const { cookie } = await h.login('09125555555');
    const r1 = await h.http.post('/api/v1/auth/refresh').set('cookie', cookie).expect(200);
    const cookie2 = String(r1.headers['set-cookie']?.[0]).split(';')[0] ?? '';
    expect(cookie2).not.toBe(cookie);
    // Reusing the old token (theft) → 401 and the new one dies too.
    const reuse = await h.http.post('/api/v1/auth/refresh').set('cookie', cookie).expect(401);
    expect(reuse.body.error.code).toBe('REFRESH_REUSED');
    await h.http.post('/api/v1/auth/refresh').set('cookie', cookie2).expect(401);
  });

  it('logout revokes the refresh token', async () => {
    const { cookie } = await h.login('09126666666');
    await h.http.post('/api/v1/auth/logout').set('cookie', cookie).expect(204);
    await h.http.post('/api/v1/auth/refresh').set('cookie', cookie).expect(401);
  });
});
