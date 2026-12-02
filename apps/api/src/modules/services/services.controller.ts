import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { FLAGS } from '@vybe/shared';
import type { AuthUser } from '../../common/auth/auth.types';
import { CurrentUser } from '../../common/auth/decorators';
import { RequireFlag } from '../flags/require-flag.guard';
import { CreateServiceDto, ServiceDto } from './dto/service.dto';
import { ServicesService } from './services.service';

@RequireFlag(FLAGS.BIZ_PANEL)
@Controller('biz/:businessId/services')
export class ServicesController {
  constructor(private readonly services: ServicesService) {}

  @Get()
  list(@Param('businessId') businessId: string, @CurrentUser() user: AuthUser) {
    return this.services.list(businessId, user);
  }

  @Post()
  create(
    @Param('businessId') businessId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateServiceDto,
  ) {
    return this.services.create(businessId, user, dto);
  }

  @Patch(':id')
  update(
    @Param('businessId') businessId: string,
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: ServiceDto,
  ) {
    return this.services.update(businessId, id, user, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @Param('businessId') businessId: string,
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.services.remove(businessId, id, user);
  }
}
