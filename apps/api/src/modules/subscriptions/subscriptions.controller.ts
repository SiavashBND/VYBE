import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Role, SubscriberType } from '@prisma/client';
import { AuthUser } from '../../common/auth/auth.types';
import { CurrentUser, Roles } from '../../common/auth/decorators';
import {
  ActivateSubscriptionDto,
  ListSubscriptionsQuery,
  UpdatePlanDto,
} from './dto/subscription.dto';
import { SubscriptionsService } from './subscriptions.service';

@Controller()
export class SubscriptionsController {
  constructor(private readonly subs: SubscriptionsService) {}

  /** Current user's plan (business plans are shown in the biz panel). */
  @Get('me/subscription')
  async mine(@CurrentUser() user: AuthUser) {
    const sub = await this.subs.activeSubscription(SubscriberType.USER, user.id);
    return { tier: sub?.plan.tier ?? 'FREE', subscription: sub };
  }

  @Roles(Role.ADMIN)
  @Get('admin/plans')
  plans() {
    return this.subs.listPlans();
  }

  @Roles(Role.ADMIN)
  @Patch('admin/plans/:id')
  updatePlan(@Param('id') id: string, @Body() dto: UpdatePlanDto) {
    return this.subs.updatePlan(id, dto);
  }

  @Roles(Role.ADMIN)
  @Get('admin/subscriptions')
  list(@Query() q: ListSubscriptionsQuery) {
    return this.subs.listSubscriptions(q);
  }

  @Roles(Role.ADMIN)
  @Post('admin/subscriptions')
  activate(@Body() dto: ActivateSubscriptionDto) {
    return this.subs.activate(dto);
  }

  @Roles(Role.ADMIN)
  @Post('admin/subscriptions/:id/cancel')
  cancel(@Param('id') id: string) {
    return this.subs.cancel(id);
  }
}
