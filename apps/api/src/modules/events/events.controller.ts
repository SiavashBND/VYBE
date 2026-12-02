import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { Role } from '@prisma/client';
import { FLAGS } from '@vybe/shared';
import type { AuthUser } from '../../common/auth/auth.types';
import { CurrentUser, Roles } from '../../common/auth/decorators';
import { RequireFlag } from '../flags/require-flag.guard';
import {
  AdminCreateEventDto,
  AdminEventStatusDto,
  AdminListEventsQuery,
  CreateEventDto,
  EventDto,
} from './dto/event.dto';
import { EventsService } from './events.service';

@Controller()
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @RequireFlag(FLAGS.BIZ_PANEL)
  @Get('biz/:businessId/events')
  list(@Param('businessId') businessId: string, @CurrentUser() user: AuthUser) {
    return this.events.listForBusiness(businessId, user);
  }

  @RequireFlag(FLAGS.BIZ_PANEL)
  @Post('biz/:businessId/events')
  create(
    @Param('businessId') businessId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateEventDto,
  ) {
    return this.events.create(businessId, user, dto);
  }

  @RequireFlag(FLAGS.BIZ_PANEL)
  @Patch('biz/:businessId/events/:id')
  update(
    @Param('businessId') businessId: string,
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: EventDto,
  ) {
    return this.events.update(businessId, id, user, dto);
  }

  @RequireFlag(FLAGS.BIZ_PANEL)
  @Delete('biz/:businessId/events/:id')
  @HttpCode(204)
  cancel(
    @Param('businessId') businessId: string,
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.events.cancel(businessId, id, user);
  }

  @Roles(Role.ADMIN)
  @Get('admin/events')
  adminList(@Query() q: AdminListEventsQuery) {
    return this.events.adminList(q.status);
  }

  @Roles(Role.ADMIN)
  @Post('admin/events')
  adminCreate(@Body() dto: AdminCreateEventDto) {
    return this.events.adminCreate(dto);
  }

  @Roles(Role.ADMIN)
  @Post('admin/events/:id/status')
  setStatus(@Param('id') id: string, @Body() dto: AdminEventStatusDto) {
    return this.events.setStatus(id, dto.status);
  }
}
