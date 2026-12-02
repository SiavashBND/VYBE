import { Body, Controller, Delete, Get, Param, Put, Req } from '@nestjs/common';
import { Role } from '@prisma/client';
import type { ResolvedFlags } from '@vybe/shared';
import { AuthedRequest, Public, Roles } from '../../common/auth/decorators';
import { UpsertFlagDto } from './dto/upsert-flag.dto';
import { FlagContextService } from './flag-context.service';
import { FlagsService } from './flags.service';

@Controller()
export class FlagsController {
  constructor(
    private readonly flags: FlagsService,
    private readonly context: FlagContextService,
  ) {}

  /** Flags resolved for the current user / anon id / city / tier. */
  @Public()
  @Get('flags')
  async resolved(@Req() req: AuthedRequest): Promise<ResolvedFlags> {
    return this.flags.resolveAll(await this.context.fromRequest(req));
  }

  @Roles(Role.ADMIN)
  @Get('admin/flags')
  list() {
    return this.flags.list();
  }

  @Roles(Role.ADMIN)
  @Put('admin/flags/:key')
  upsert(@Param('key') key: string, @Body() dto: UpsertFlagDto) {
    return this.flags.upsert(key, dto);
  }

  @Roles(Role.ADMIN)
  @Delete('admin/flags/:key')
  remove(@Param('key') key: string) {
    return this.flags.remove(key);
  }
}
