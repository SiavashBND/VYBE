import { Module } from '@nestjs/common';
import { BusinessesModule } from '../businesses/businesses.module';
import { EventsModule } from '../events/events.module';
import { PassportModule } from '../passport/passport.module';
import { ReportsModule } from '../reports/reports.module';
import { UsersModule } from '../users/users.module';
import { AdminController } from './admin.controller';

@Module({
  imports: [BusinessesModule, EventsModule, PassportModule, ReportsModule, UsersModule],
  controllers: [AdminController],
})
export class AdminModule {}
