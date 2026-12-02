import { Injectable } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import type { AuthedRequest } from '../../common/auth/decorators';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { UsersService } from '../users/users.service';
import type { FlagContext } from './flags.service';

/** Builds the targeting context (user, anon id, city, tier) for a request. */
@Injectable()
export class FlagContextService {
  constructor(private readonly moduleRef: ModuleRef) {}

  async fromRequest(req: AuthedRequest): Promise<FlagContext> {
    const anon = req.headers['x-anon-id'];
    const cityHeader = req.headers['x-city'];
    const cityQuery = typeof req.query?.city === 'string' ? req.query.city : undefined;
    const ctx: FlagContext = {
      anonId: typeof anon === 'string' ? anon : undefined,
      city: cityQuery ?? (typeof cityHeader === 'string' ? cityHeader : undefined),
    };
    if (req.user) {
      // Resolved lazily to avoid a module import cycle (users/subscriptions use flags too).
      const users = this.moduleRef.get(UsersService, { strict: false });
      const subs = this.moduleRef.get(SubscriptionsService, { strict: false });
      const [citySlug, tier] = await Promise.all([
        users.citySlugOf(req.user.id),
        subs.tierFor('USER', req.user.id),
      ]);
      ctx.userId = req.user.id;
      ctx.city = citySlug ?? ctx.city;
      ctx.tier = tier;
    }
    return ctx;
  }
}
