import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { Role } from '@prisma/client';
import { FLAGS } from '@vybe/shared';
import type { AuthUser } from '../../common/auth/auth.types';
import { AnonId, CurrentUser, Public, Roles } from '../../common/auth/decorators';
import { RequireFlag } from '../flags/require-flag.guard';
import { DiscoveryService } from './discovery.service';
import {
  HomeQuery,
  HomeSectionDto,
  NowQuery,
  SearchQuery,
  UpdateHomeSectionDto,
} from './dto/discovery.dto';

@Controller()
export class DiscoveryController {
  constructor(private readonly discovery: DiscoveryService) {}

  @Public()
  @Get('discover/home')
  home(@Query() q: HomeQuery) {
    return this.discovery.home(q.city, q.near);
  }

  @Public()
  @Get('discover/search')
  search(@Query() q: SearchQuery) {
    return this.discovery.search(q);
  }

  @Public()
  @RequireFlag(FLAGS.DISCOVER_NOW)
  @Get('discover/now')
  now(@Query() q: NowQuery) {
    return this.discovery.now(q);
  }

  @Public()
  @Get('businesses/:slug')
  place(@Param('slug') slug: string, @CurrentUser() user?: AuthUser, @AnonId() anonId?: string) {
    return this.discovery.place(slug, { userId: user?.id, anonId });
  }

  @Public()
  @Get('events/:id')
  event(@Param('id') id: string, @CurrentUser() user?: AuthUser, @AnonId() anonId?: string) {
    return this.discovery.event(id, { userId: user?.id, anonId });
  }

  @Roles(Role.ADMIN)
  @Get('admin/home-sections')
  sections(@Query('cityId') cityId?: string) {
    return this.discovery.listSections(cityId);
  }

  @Roles(Role.ADMIN)
  @Post('admin/home-sections')
  createSection(@Body() dto: HomeSectionDto) {
    return this.discovery.createSection(dto);
  }

  @Roles(Role.ADMIN)
  @Patch('admin/home-sections/:id')
  updateSection(@Param('id') id: string, @Body() dto: UpdateHomeSectionDto) {
    return this.discovery.updateSection(id, dto);
  }

  @Roles(Role.ADMIN)
  @Delete('admin/home-sections/:id')
  @HttpCode(204)
  async deleteSection(@Param('id') id: string): Promise<void> {
    await this.discovery.deleteSection(id);
  }
}
