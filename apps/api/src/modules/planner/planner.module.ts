import { Module } from '@nestjs/common';
import { AnalyticsModule } from '../analytics/analytics.module';
import { BusinessesModule } from '../businesses/businesses.module';
import { DiscoveryModule } from '../discovery/discovery.module';
import { EventsModule } from '../events/events.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { ServicesModule } from '../services/services.module';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module';
import { PlannerController } from './planner.controller';
import { PlannerService } from './planner.service';
import { SavedService } from './saved.service';

@Module({
  imports: [
    AnalyticsModule,
    BusinessesModule,
    DiscoveryModule,
    EventsModule,
    NotificationsModule,
    ServicesModule,
    SubscriptionsModule,
  ],
  controllers: [PlannerController],
  providers: [PlannerService, SavedService],
})
export class PlannerModule {}
