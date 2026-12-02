import { Module } from '@nestjs/common';
import { BusinessesModule } from '../businesses/businesses.module';
import { CategoriesModule } from '../categories/categories.module';
import { CitiesModule } from '../cities/cities.module';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';

@Module({
  imports: [BusinessesModule, CategoriesModule, CitiesModule],
  controllers: [EventsController],
  providers: [EventsService],
  exports: [EventsService],
})
export class EventsModule {}
