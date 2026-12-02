import { Body, Controller, Get, Param, Patch, Post, Query, Res } from '@nestjs/common';
import { Role } from '@prisma/client';
import { FLAGS } from '@vybe/shared';
import type { Response } from 'express';
import type { AuthUser } from '../../common/auth/auth.types';
import { CurrentUser, Roles } from '../../common/auth/decorators';
import { RequireFlag } from '../flags/require-flag.guard';
import { BusinessesService } from './businesses.service';
import {
  AdminBusinessStatusDto,
  AdminListBusinessesQuery,
  CreateBusinessDto,
  UpdateBusinessDto,
} from './dto/business.dto';
import { QrService } from './qr.service';

@Controller()
export class BusinessesController {
  constructor(
    private readonly businesses: BusinessesService,
    private readonly qr: QrService,
  ) {}

  @RequireFlag(FLAGS.BIZ_PANEL)
  @Post('biz')
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateBusinessDto) {
    return this.businesses.create(user, dto);
  }

  @RequireFlag(FLAGS.BIZ_PANEL)
  @Get('biz')
  mine(@CurrentUser() user: AuthUser) {
    return this.businesses.mine(user.id);
  }

  @RequireFlag(FLAGS.BIZ_PANEL)
  @Get('biz/:id')
  async get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const b = await this.businesses.getOwned(id, user);
    return { ...b, checkInUrl: this.qr.checkInUrl(b.qrToken) };
  }

  @RequireFlag(FLAGS.BIZ_PANEL)
  @Patch('biz/:id')
  update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdateBusinessDto) {
    return this.businesses.update(id, user, dto);
  }

  /** Printable QR: ?format=png (default) | pdf */
  @RequireFlag(FLAGS.BIZ_PANEL)
  @Get('biz/:id/qr')
  async qrCode(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Query('format') format: string | undefined,
    @Res() res: Response,
  ) {
    const b = await this.businesses.getOwned(id, user);
    const pdf = format === 'pdf';
    const ext = pdf ? 'pdf' : 'png';
    const body = pdf
      ? await this.qr.pdf(b.name, b.qrToken)
      : await this.qr.poster(b.name, b.qrToken);
    res
      .type(pdf ? 'application/pdf' : 'image/png')
      .setHeader(
        'content-disposition',
        // ASCII fallback + RFC 5987 UTF-8 name (slugs may be Persian).
        `attachment; filename="vybe-qr.${ext}"; filename*=UTF-8''${encodeURIComponent(`vybe-qr-${b.slug}.${ext}`)}`,
      )
      .send(body);
  }

  @Roles(Role.ADMIN)
  @Get('admin/businesses')
  adminList(@Query() q: AdminListBusinessesQuery) {
    return this.businesses.adminList(q);
  }

  @Roles(Role.ADMIN)
  @Post('admin/businesses/:id/status')
  setStatus(@Param('id') id: string, @Body() dto: AdminBusinessStatusDto) {
    return this.businesses.setStatus(id, dto.status, dto.foundingPartner);
  }
}
