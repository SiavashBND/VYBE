import { Controller, Get, HttpStatus, Res, VERSION_NEUTRAL } from '@nestjs/common';
import type { Response } from 'express';
import { HealthResponse, HealthStatus } from '@vybe/shared';
import { Public } from '../common/auth/decorators';
import { PrismaService } from '../infra/prisma.service';
import { RedisService } from '../infra/redis.service';

const CHECK_TIMEOUT_MS = 2000;

function withTimeout<T>(promise: Promise<T>): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error('health check timeout')), CHECK_TIMEOUT_MS),
    ),
  ]);
}

@Public()
@Controller({ path: 'health', version: VERSION_NEUTRAL })
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  /** Liveness: the process is up. Never checks dependencies. */
  @Get('live')
  live(): HealthResponse {
    return { status: HealthStatus.Ok };
  }

  /** Readiness: the app can serve traffic (DB + Redis reachable). */
  @Get('ready')
  async ready(@Res({ passthrough: true }) res: Response): Promise<HealthResponse> {
    const [db, redis] = await Promise.all([
      this.check(() => this.prisma.$queryRaw`SELECT 1`),
      this.check(() => this.redis.ping()),
    ]);
    const healthy = db === HealthStatus.Ok && redis === HealthStatus.Ok;
    res.status(healthy ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE);
    return { status: healthy ? HealthStatus.Ok : HealthStatus.Error, checks: { db, redis } };
  }

  private async check(fn: () => Promise<unknown>): Promise<HealthStatus> {
    try {
      const result = await withTimeout(fn());
      return result === false ? HealthStatus.Error : HealthStatus.Ok;
    } catch {
      return HealthStatus.Error;
    }
  }
}
