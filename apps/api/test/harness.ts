import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaClient, Role } from '@prisma/client';
import { FLAG_DESCRIPTIONS } from '@vybe/shared';
import request from 'supertest';
import { seedBase } from '../prisma/seed/base';
import { ConsoleSmsProvider } from '../src/adapters/sms/console-sms.provider';
import { SMS_ADAPTER } from '../src/adapters/sms/sms.adapter';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/bootstrap';
import { FlagsService } from '../src/modules/flags/flags.service';
import { RedisService } from '../src/infra/redis.service';

export interface Harness {
  app: INestApplication;
  http: ReturnType<typeof request>;
  prisma: PrismaClient;
  /** Logs in (creating the user) and returns an access token. */
  login(phone: string, role?: Role): Promise<{ token: string; userId: string; cookie: string }>;
  enableAllFlags(): Promise<void>;
  setFlag(
    key: string,
    enabled: boolean,
    extra?: { rollout?: number; cities?: string[]; tiers?: string[] },
  ): Promise<void>;
  close(): Promise<void>;
}

const TABLES_SQL = `SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename <> '_prisma_migrations'`;

export async function resetDb(prisma: PrismaClient): Promise<void> {
  const tables = await prisma.$queryRawUnsafe<Array<{ tablename: string }>>(TABLES_SQL);
  await prisma.$executeRawUnsafe(
    `TRUNCATE ${tables.map((t) => `"${t.tablename}"`).join(', ')} RESTART IDENTITY CASCADE`,
  );
  await seedBase(prisma);
}

export async function createHarness(): Promise<Harness> {
  const prisma = new PrismaClient();
  await resetDb(prisma);
  const redisUrl = process.env.REDIS_URL ?? '';
  const pre = new (await import('ioredis')).default(redisUrl);
  await pre.flushdb();
  pre.disconnect();
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication({ logger: false });
  await configureApp(app);
  await app.init();
  const sms = app.get<ConsoleSmsProvider>(SMS_ADAPTER);
  const flags = app.get(FlagsService);
  const http = request(app.getHttpServer());

  return {
    app,
    http,
    prisma,
    async login(phone, role) {
      await clearRateLimits(app);
      await http.post('/api/v1/auth/otp/request').send({ phone }).expect(200);
      const code = sms.latest(phone)?.code ?? '';
      const res = await http.post('/api/v1/auth/otp/verify').send({ phone, code }).expect(200);
      if (role) await prisma.user.update({ where: { phone }, data: { role } });
      const cookie = String(res.headers['set-cookie']?.[0] ?? '').split(';')[0] ?? '';
      return { token: res.body.accessToken as string, userId: res.body.user.id as string, cookie };
    },
    async enableAllFlags() {
      for (const key of Object.keys(FLAG_DESCRIPTIONS)) {
        await prisma.featureFlag.update({ where: { key }, data: { enabled: true, rollout: 100 } });
      }
      flags.invalidate();
    },
    async setFlag(key, enabled, extra = {}) {
      await prisma.featureFlag.update({
        where: { key },
        data: {
          enabled,
          rollout: extra.rollout ?? 100,
          cities: extra.cities ?? [],
          tiers: extra.tiers ?? [],
        },
      });
      flags.invalidate();
    },
    async close() {
      await app.close();
      await prisma.$disconnect();
    },
  };
}

/** Clears OTP / API rate-limit counters (not queue keys). */
export async function clearRateLimits(app: INestApplication): Promise<void> {
  const r = app.get(RedisService).client;
  const keys = [...(await r.keys('otp:rl:*')), ...(await r.keys('rl:*'))];
  if (keys.length) await r.del(...keys);
}

export const auth = (token: string) => ({ authorization: `Bearer ${token}` });

/** Polls until `fn` returns a truthy value (for queue-driven effects). */
export async function eventually<T>(
  fn: () => Promise<T>,
  timeoutMs = 5000,
): Promise<NonNullable<T>> {
  const start = Date.now();
  for (;;) {
    const v = await fn();
    if (v) return v as NonNullable<T>;
    if (Date.now() - start > timeoutMs) throw new Error('eventually: timed out');
    await new Promise((r) => setTimeout(r, 100));
  }
}

/** Creates an approved business (with owner) directly in the DB for tests. */
export async function makeBusiness(
  prisma: PrismaClient,
  over: Partial<{
    slug: string;
    name: string;
    categorySlug: string;
    lat: number;
    lng: number;
    tags: string[];
    hours: object;
    ownerPhone: string;
  }> = {},
) {
  const city = await prisma.city.findUniqueOrThrow({ where: { slug: 'tehran' } });
  const cat = await prisma.category.findUniqueOrThrow({
    where: { slug: over.categorySlug ?? 'food-dining' },
  });
  const phone = over.ownerPhone ?? `0912${Math.floor(1000000 + Math.random() * 8999999)}`;
  const owner = await prisma.user.upsert({
    where: { phone },
    create: { phone, role: 'BUSINESS_OWNER' },
    update: {},
  });
  const all = {
    sat: [['00:00', '23:59']],
    sun: [['00:00', '23:59']],
    mon: [['00:00', '23:59']],
    tue: [['00:00', '23:59']],
    wed: [['00:00', '23:59']],
    thu: [['00:00', '23:59']],
    fri: [['00:00', '23:59']],
  };
  return prisma.business.create({
    data: {
      slug: over.slug ?? `b-${Math.random().toString(36).slice(2, 8)}`,
      name: over.name ?? 'کافه تست',
      ownerId: owner.id,
      categoryId: cat.id,
      cityId: city.id,
      lat: over.lat ?? 35.7,
      lng: over.lng ?? 51.4,
      tags: over.tags ?? [],
      openingHours: over.hours ?? all,
      status: 'APPROVED',
    },
  });
}
