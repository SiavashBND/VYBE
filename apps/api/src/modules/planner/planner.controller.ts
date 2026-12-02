import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { FLAGS } from '@vybe/shared';
import type { AuthUser } from '../../common/auth/auth.types';
import { CurrentUser } from '../../common/auth/decorators';
import { RequireFlag } from '../flags/require-flag.guard';
import {
  CreatePlannerEntryDto,
  PlannerQuery,
  SaveDto,
  SyncSavedDto,
  UpdatePlannerEntryDto,
} from './dto/planner.dto';
import { PlannerService } from './planner.service';
import { SavedService } from './saved.service';

@RequireFlag(FLAGS.PLANNER)
@Controller('me')
export class PlannerController {
  constructor(
    private readonly saved: SavedService,
    private readonly planner: PlannerService,
  ) {}

  @Get('saved')
  listSaved(@CurrentUser() user: AuthUser) {
    return this.saved.list(user.id);
  }

  @Post('saved')
  save(@CurrentUser() user: AuthUser, @Body() dto: SaveDto) {
    return this.saved.save(user.id, dto);
  }

  @Post('saved/sync')
  sync(@CurrentUser() user: AuthUser, @Body() dto: SyncSavedDto) {
    return this.saved.sync(user.id, dto.items);
  }

  @Delete('saved')
  @HttpCode(204)
  unsave(@CurrentUser() user: AuthUser, @Body() dto: SaveDto) {
    return this.saved.remove(user.id, dto);
  }

  @Get('planner')
  list(@CurrentUser() user: AuthUser, @Query() q: PlannerQuery) {
    return this.planner.list(user.id, q.from, q.to);
  }

  @Post('planner')
  create(@CurrentUser() user: AuthUser, @Body() dto: CreatePlannerEntryDto) {
    return this.planner.create(user.id, dto);
  }

  @Patch('planner/:id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdatePlannerEntryDto,
  ) {
    return this.planner.update(user.id, id, dto);
  }

  @Delete('planner/:id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.planner.remove(user.id, id);
  }
}
