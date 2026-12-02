import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { DevController } from './dev.controller';
import { IdentityController } from './identity.controller';
import { IdentityService } from './identity.service';

@Module({
  imports: [UsersModule],
  controllers: [IdentityController, DevController],
  providers: [IdentityService],
})
export class IdentityModule {}
