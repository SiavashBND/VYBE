import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { FLAGS } from '@vybe/shared';
import type { Response } from 'express';
import type { AuthUser } from '../../common/auth/auth.types';
import { CurrentUser, Public, Roles } from '../../common/auth/decorators';
import { CursorQuery } from '../../common/pagination';
import { RequireFlag } from '../flags/require-flag.guard';
import { CheckInService } from './checkin.service';
import {
  CardQuery,
  CreatePassportEntryDto,
  PhotoDto,
  UpdatePassportEntryDto,
} from './dto/passport.dto';
import { PassportService } from './passport.service';
import { UsersService } from '../users/users.service';
import { StampsService } from './stamps.service';

@Controller()
export class PassportController {
  constructor(
    private readonly passport: PassportService,
    private readonly checkins: CheckInService,
    private readonly stamps: StampsService,
    private readonly users: UsersService,
  ) {}

  /** Public profile + public passport highlights. */
  @Public()
  @RequireFlag(FLAGS.PUBLIC_PROFILE)
  @Get('users/:username')
  async publicProfile(@Param('username') username: string) {
    const { id, ...profile } = await this.users.publicByUsername(username);
    return { ...profile, ...(await this.passport.publicHighlights(id)) };
  }

  @Public()
  @RequireFlag(FLAGS.CHECKIN)
  @Get('checkin/:qrToken')
  preview(@Param('qrToken') qrToken: string) {
    return this.checkins.preview(qrToken);
  }

  @RequireFlag(FLAGS.CHECKIN)
  @Post('checkin/:qrToken')
  checkIn(@CurrentUser() user: AuthUser, @Param('qrToken') qrToken: string) {
    return this.checkins.checkIn(user.id, qrToken);
  }

  @RequireFlag(FLAGS.PASSPORT)
  @Get('me/passport')
  list(@CurrentUser() user: AuthUser, @Query() q: CursorQuery) {
    return this.passport.list(user.id, q.cursor, q.limit);
  }

  @RequireFlag(FLAGS.PASSPORT)
  @Get('me/passport/stats')
  stats(@CurrentUser() user: AuthUser) {
    return this.passport.stats(user.id);
  }

  @RequireFlag(FLAGS.PASSPORT)
  @Get('me/passport/:id')
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.passport.get(user.id, id);
  }

  @RequireFlag(FLAGS.PASSPORT)
  @Post('me/passport')
  create(@CurrentUser() user: AuthUser, @Body() dto: CreatePassportEntryDto) {
    return this.passport.create(user.id, dto);
  }

  @RequireFlag(FLAGS.PASSPORT)
  @Patch('me/passport/:id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdatePassportEntryDto,
  ) {
    return this.passport.update(user.id, id, dto);
  }

  @RequireFlag(FLAGS.PASSPORT)
  @Delete('me/passport/:id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.passport.remove(user.id, id);
  }

  /** Attach an uploaded photo (get the signed URL from POST /media/uploads first). */
  @RequireFlag(FLAGS.PASSPORT)
  @Post('me/passport/:id/photo')
  photo(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: PhotoDto) {
    return this.passport.setPhoto(user.id, id, dto.key);
  }

  @RequireFlag(FLAGS.SHARE_CARD)
  @Get('me/passport/:id/card')
  async card(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Query() q: CardQuery,
    @Res() res: Response,
  ) {
    const png = await this.passport.card(user.id, id, q.format ?? 'story');
    res.type('image/png').setHeader('cache-control', 'private, max-age=300').send(png);
  }

  @RequireFlag(FLAGS.STAMPS)
  @Get('me/stamps')
  myStamps(@CurrentUser() user: AuthUser) {
    return this.stamps.progress(user.id);
  }

  @Roles(Role.ADMIN)
  @Get('admin/stamps')
  adminStamps() {
    return this.stamps.list();
  }

  @Roles(Role.ADMIN)
  @Post('admin/stamps')
  createStamp(
    @Body()
    body: {
      slug: string;
      name: string;
      description: string;
      iconUrl: string;
      rule: object;
    },
  ) {
    return this.stamps.create(body);
  }

  @Roles(Role.ADMIN)
  @Patch('admin/stamps/:id')
  updateStamp(
    @Param('id') id: string,
    @Body() body: { name?: string; description?: string; iconUrl?: string; rule?: object },
  ) {
    return this.stamps.update(id, body);
  }
}
