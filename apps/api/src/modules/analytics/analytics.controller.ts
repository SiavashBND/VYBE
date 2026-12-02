import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { AnalyticsType } from '@prisma/client';
import type { AuthUser } from '../../common/auth/auth.types';
import { AnonId, CurrentUser, Public } from '../../common/auth/decorators';
import { AnalyticsService } from './analytics.service';
import { TrackClickDto } from './dto/track.dto';

@Controller('track')
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  /** Every contact/booking click is logged (product rule). */
  @Public()
  @Post('click')
  @HttpCode(202)
  async click(
    @Body() dto: TrackClickDto,
    @CurrentUser() user?: AuthUser,
    @AnonId() anonId?: string,
  ) {
    await this.analytics.track({
      type: AnalyticsType[dto.type],
      userId: user?.id,
      anonId,
      businessId: dto.businessId,
      eventId: dto.eventId,
      meta: dto.target ? { target: dto.target } : undefined,
    });
    return { ok: true };
  }
}
