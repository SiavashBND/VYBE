import { Module } from '@nestjs/common';
import { BusinessesModule } from '../businesses/businesses.module';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';

@Module({
  imports: [BusinessesModule, SubscriptionsModule],
  controllers: [MediaController],
  providers: [MediaService],
  exports: [MediaService],
})
export class MediaModule {}
