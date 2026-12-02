import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module';
import { CitiesModule } from '../cities/cities.module';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module';
import { UsersModule } from '../users/users.module';
import { BusinessesController } from './businesses.controller';
import { BusinessesService } from './businesses.service';
import { QrService } from './qr.service';

@Module({
  imports: [UsersModule, CategoriesModule, CitiesModule, SubscriptionsModule],
  controllers: [BusinessesController],
  providers: [BusinessesService, QrService],
  exports: [BusinessesService],
})
export class BusinessesModule {}
