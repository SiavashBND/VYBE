import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import { Job, Queue, Worker } from 'bullmq';
import Redis from 'ioredis';
import { PinoLogger } from 'nestjs-pino';
import { APP_CONFIG, AppConfig } from '../../config';

export type Processor<T> = (job: Job<T>) => Promise<void>;

/** Thin BullMQ wrapper: one connection, named queues, workers only if QUEUE_WORKERS=true. */
@Injectable()
export class QueueService implements OnModuleDestroy {
  private readonly connection: Redis;
  private readonly queues = new Map<string, Queue>();
  private readonly workers: Worker[] = [];
  private readonly workerConnections: Redis[] = [];
  private readonly prefix: string;

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(QueueService.name);
    this.connection = new Redis(config.REDIS_URL, {
      maxRetriesPerRequest: null,
      lazyConnect: true,
    });
    this.connection.on('error', (err: Error) => this.logger.warn({ err }, 'Queue Redis error'));
    this.prefix = config.NODE_ENV === 'test' ? `bull-test-${process.pid}` : 'bull';
  }

  queue<T>(name: string): Queue<T> {
    let q = this.queues.get(name);
    if (!q) {
      q = new Queue(name, {
        connection: this.connection,
        prefix: this.prefix,
        defaultJobOptions: {
          removeOnComplete: 1000,
          removeOnFail: 5000,
          attempts: 3,
          backoff: { type: 'exponential', delay: 1000 },
        },
      });
      this.queues.set(name, q);
    }
    return q as Queue<T>;
  }

  registerWorker<T>(name: string, processor: Processor<T>, concurrency = 5): void {
    if (!this.config.QUEUE_WORKERS) return;
    const connection = this.connection.duplicate();
    this.workerConnections.push(connection);
    const worker = new Worker<T>(name, processor, {
      connection,
      prefix: this.prefix,
      concurrency,
    });
    worker.on('failed', (job, err) =>
      this.logger.error({ err, queue: name, jobId: job?.id }, 'Job failed'),
    );
    this.workers.push(worker);
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.all(this.workers.map((w) => w.close()));
    await Promise.all([...this.queues.values()].map((q) => q.close()));
    for (const c of this.workerConnections) c.disconnect();
    this.connection.disconnect();
  }
}
