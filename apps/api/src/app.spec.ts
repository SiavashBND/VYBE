import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from './app.module';
import { configureApp } from './bootstrap';
import { PrismaService } from './infra/prisma.service';
import { RedisService } from './infra/redis.service';

describe('App (HTTP)', () => {
  let app: INestApplication;
  const prisma = { $queryRaw: jest.fn(), $disconnect: jest.fn() };
  const redis = { ping: jest.fn(), onModuleDestroy: jest.fn() };

  beforeAll(async () => {
    process.env.DATABASE_URL = 'postgresql://u:p@localhost:5432/db';
    process.env.REDIS_URL = 'redis://localhost:6379';
    process.env.LOG_LEVEL = 'silent';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(RedisService)
      .useValue(redis)
      .compile();
    app = moduleRef.createNestApplication({ logger: false });
    await configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health/live returns ok without touching dependencies', async () => {
    const res = await request(app.getHttpServer()).get('/health/live').expect(200);
    expect(res.body).toEqual({ status: 'ok' });
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });

  it('GET /health/ready returns 200 when DB and Redis are up', async () => {
    prisma.$queryRaw.mockResolvedValueOnce([{ '?column?': 1 }]);
    redis.ping.mockResolvedValueOnce(true);
    const res = await request(app.getHttpServer()).get('/health/ready').expect(200);
    expect(res.body).toEqual({ status: 'ok', checks: { db: 'ok', redis: 'ok' } });
  });

  it('GET /health/ready returns 503 when a dependency is down', async () => {
    prisma.$queryRaw.mockRejectedValueOnce(new Error('db down'));
    redis.ping.mockResolvedValueOnce(true);
    const res = await request(app.getHttpServer()).get('/health/ready').expect(503);
    expect(res.body).toEqual({ status: 'error', checks: { db: 'error', redis: 'ok' } });
  });

  it('returns the shared error shape with a request id for unknown routes', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/does-not-exist')
      .set('x-request-id', 'test-req-1')
      .expect(404);
    expect(res.headers['x-request-id']).toBe('test-req-1');
    expect(res.body).toEqual({
      error: expect.objectContaining({
        statusCode: 404,
        code: 'NOT_FOUND',
        requestId: 'test-req-1',
      }),
    });
  });
});
