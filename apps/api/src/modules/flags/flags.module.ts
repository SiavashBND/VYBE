import { Global, Module } from '@nestjs/common';
import { FlagContextService } from './flag-context.service';
import { FlagsController } from './flags.controller';
import { FlagsService } from './flags.service';
import { RequireFlagGuard } from './require-flag.guard';

@Global()
@Module({
  controllers: [FlagsController],
  providers: [FlagsService, FlagContextService, RequireFlagGuard],
  exports: [FlagsService, FlagContextService, RequireFlagGuard],
})
export class FlagsModule {}
