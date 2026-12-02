import { Module } from '@nestjs/common';
import { BusinessesModule } from '../businesses/businesses.module';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';
import { BizStatsController } from './biz-stats.controller';

@Module({
  imports: [BusinessesModule, SubscriptionsModule],
  controllers: [AnalyticsController, BizStatsController],
  providers: [AnalyticsService],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}
