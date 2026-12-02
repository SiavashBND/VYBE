import { PrismaService } from '../../src/infra/prisma.service';
import { createHarness, Harness } from '../harness';

describe('Health (A4)', () => {
  let h: Harness;
  beforeAll(async () => (h = await createHarness()));
  afterAll(() => h.close());

  it('live and ready are public', async () => {
    await h.http.get('/health/live').expect(200, { status: 'ok' });
    await h.http
      .get('/health/ready')
      .expect(200, { status: 'ok', checks: { db: 'ok', redis: 'ok' } });
  });

  it('ready fails when the DB is down', async () => {
    const prisma = h.app.get(PrismaService);
    const spy = jest.spyOn(prisma, '$queryRaw').mockRejectedValueOnce(new Error('db down'));
    const res = await h.http.get('/health/ready').expect(503);
    expect(res.body.checks).toEqual({ db: 'error', redis: 'ok' });
    spy.mockRestore();
  });

  it('errors use the shared shape with a request id', async () => {
    const res = await h.http.get('/api/v1/nope').set('x-request-id', 'req-123').expect(404);
    expect(res.headers['x-request-id']).toBe('req-123');
    expect(res.body.error).toMatchObject({
      statusCode: 404,
      code: 'NOT_FOUND',
      requestId: 'req-123',
    });
  });

  it('protected routes need a token', async () => {
    const res = await h.http.get('/api/v1/me').expect(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });
});
