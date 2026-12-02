import { Global, Module } from '@nestjs/common';
import { RedisThrottlerStorage } from '../common/throttle/redis-throttler.storage';
import { PrismaService } from './prisma.service';
import { RedisService } from './redis.service';

@Global()
@Module({
  providers: [PrismaService, RedisService, RedisThrottlerStorage],
  exports: [PrismaService, RedisService, RedisThrottlerStorage],
})
export class InfraModule {}
