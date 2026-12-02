import { BadRequestException, Controller, Get, Param, Query } from '@nestjs/common';
import { SubscriberType } from '@prisma/client';
import { ENTITLEMENTS, FLAGS } from '@vybe/shared';
import type { AuthUser } from '../../common/auth/auth.types';
import { CurrentUser } from '../../common/auth/decorators';
import { addDays } from '../../common/time';
import { BusinessesService } from '../businesses/businesses.service';
import { DateRangeQuery } from '../discovery/dto/discovery.dto';
import { RequireFlag } from '../flags/require-flag.guard';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { AnalyticsService } from './analytics.service';

/** Business dashboard stats; detail level comes from the plan entitlement, not plan names. */
@RequireFlag(FLAGS.BIZ_PANEL)
@Controller('biz/:id')
export class BizStatsController {
  constructor(
    private readonly analytics: AnalyticsService,
    private readonly businesses: BusinessesService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  @Get('stats')
  async stats(@CurrentUser() user: AuthUser, @Param('id') id: string, @Query() q: DateRangeQuery) {
    await this.businesses.getOwned(id, user);
    const to = q.to ? new Date(q.to) : new Date();
    const from = q.from ? new Date(q.from) : addDays(to, -30);
    if (from >= to) throw new BadRequestException('from must be before to');
    const level = await this.subscriptions.entitlement<string>(
      { type: SubscriberType.BUSINESS, id },
      ENTITLEMENTS.BIZ_ANALYTICS,
    );
    const stats = await this.analytics.businessStats(id, from, to, level === 'detailed');
    return { level: level ?? 'basic', ...stats };
  }

  @Get('subscription')
  async subscription(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    await this.businesses.getOwned(id, user);
    const sub = await this.subscriptions.activeSubscription(SubscriberType.BUSINESS, id);
    return { tier: sub?.plan.tier ?? 'FREE', subscription: sub };
  }
}
