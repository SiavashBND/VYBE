import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { PinoLogger } from 'nestjs-pino';
import { APP_CONFIG, AppConfig } from '../config';

@Injectable()
export class RedisService implements OnModuleDestroy {
  readonly client: Redis;

  constructor(
    @Inject(APP_CONFIG) config: AppConfig,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(RedisService.name);
    this.client = new Redis(config.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1 });
    // Without a listener ioredis prints raw stacks; keep logs structured.
    this.client.on('error', (err: Error) => this.logger.warn({ err }, 'Redis connection error'));
  }

  async ensureConnected(): Promise<void> {
    if (this.client.status === 'wait') await this.client.connect();
  }

  async ping(): Promise<boolean> {
    await this.ensureConnected();
    return (await this.client.ping()) === 'PONG';
  }

  /** Fixed-window counter. Returns the count after increment. */
  async hit(key: string, windowSec: number): Promise<number> {
    await this.ensureConnected();
    const n = await this.client.incr(key);
    if (n === 1) await this.client.expire(key, windowSec);
    return n;
  }

  async onModuleDestroy(): Promise<void> {
    this.client.disconnect();
  }
}
