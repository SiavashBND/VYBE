import { Module } from '@nestjs/common';
import { AnalyticsModule } from '../analytics/analytics.module';
import { BusinessesModule } from '../businesses/businesses.module';
import { CategoriesModule } from '../categories/categories.module';
import { EventsModule } from '../events/events.module';
import { MediaModule } from '../media/media.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { UsersModule } from '../users/users.module';
import { CardService } from './card.service';
import { CheckInService } from './checkin.service';
import { PassportController } from './passport.controller';
import { PassportService } from './passport.service';
import { StampsService } from './stamps.service';

@Module({
  imports: [
    AnalyticsModule,
    BusinessesModule,
    CategoriesModule,
    EventsModule,
    MediaModule,
    NotificationsModule,
    UsersModule,
  ],
  controllers: [PassportController],
  providers: [PassportService, CheckInService, StampsService, CardService],
  exports: [PassportService, CheckInService],
})
export class PassportModule {}
