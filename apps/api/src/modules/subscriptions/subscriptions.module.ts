import { Module, OnModuleInit } from '@nestjs/common';
import { QueueService } from '../../common/queue/queue.service';
import { SubscriptionsController } from './subscriptions.controller';
import { SubscriptionsService } from './subscriptions.service';

@Module({
  controllers: [SubscriptionsController],
  providers: [SubscriptionsService],
  exports: [SubscriptionsService],
})
export class SubscriptionsModule implements OnModuleInit {
  constructor(
    private readonly queues: QueueService,
    private readonly subs: SubscriptionsService,
  ) {}

  async onModuleInit(): Promise<void> {
    // Hourly expiry sweep.
    this.queues.registerWorker(
      'subscriptions',
      async () => {
        await this.subs.expireDue();
      },
      1,
    );
    await this.queues
      .queue('subscriptions')
      .upsertJobScheduler('expire-due', { every: 60 * 60 * 1000 }, { name: 'expire-due' });
  }
}
