import { Module } from '@nestjs/common';
import { AnalyticsModule } from '../analytics/analytics.module';
import { BusinessesModule } from '../businesses/businesses.module';
import { CampaignsModule } from '../campaigns/campaigns.module';
import { CategoriesModule } from '../categories/categories.module';
import { CitiesModule } from '../cities/cities.module';
import { EventsModule } from '../events/events.module';
import { PassportModule } from '../passport/passport.module';
import { CardsService } from './cards.service';
import { DiscoveryController } from './discovery.controller';
import { DiscoveryService } from './discovery.service';

@Module({
  imports: [
    AnalyticsModule,
    BusinessesModule,
    CampaignsModule,
    CategoriesModule,
    CitiesModule,
    EventsModule,
    PassportModule,
  ],
  controllers: [DiscoveryController],
  providers: [DiscoveryService, CardsService],
  exports: [DiscoveryService],
})
export class DiscoveryModule {}
