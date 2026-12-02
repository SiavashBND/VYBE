import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { AnalyticsType, SavedTarget } from '@prisma/client';
import { ENTITLEMENTS } from '@vybe/shared';
import { PrismaService } from '../../infra/prisma.service';
import { AnalyticsService } from '../analytics/analytics.service';
import { BusinessesService } from '../businesses/businesses.service';
import { DiscoveryService } from '../discovery/discovery.service';
import { EventsService } from '../events/events.service';
import { ServicesService } from '../services/services.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import type { SaveDto } from './dto/planner.dto';

/** One-tap saves. Guests save locally in the browser; the web app syncs them after login. */
@Injectable()
export class SavedService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly businesses: BusinessesService,
    private readonly events: EventsService,
    private readonly services: ServicesService,
    private readonly discovery: DiscoveryService,
    private readonly analytics: AnalyticsService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  /** Resolves the target; returns its business id (for analytics) or throws if missing. */
  private async target(dto: SaveDto): Promise<{ businessId?: string; eventId?: string }> {
    if (dto.targetType === SavedTarget.BUSINESS) {
      if (!(await this.businesses.exists(dto.targetId)))
        throw new NotFoundException('Place not found');
      return { businessId: dto.targetId };
    }
    if (dto.targetType === SavedTarget.EVENT) {
      const e = await this.events.publicById(dto.targetId);
      return { eventId: e.id, businessId: e.businessId ?? undefined };
    }
    const s = await this.services.publicById(dto.targetId);
    if (!s) throw new NotFoundException('Service not found');
    return { businessId: s.businessId };
  }

  async list(userId: string) {
    const rows = await this.prisma.savedItem.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    const cards = await this.discovery.cardsFor(
      rows
        .filter((r) => r.targetType !== SavedTarget.SERVICE)
        .map((r) => ({ targetType: r.targetType as 'BUSINESS' | 'EVENT', targetId: r.targetId })),
    );
    const byKey = new Map(
      cards.map((c) => [`${c.type === 'business' ? 'BUSINESS' : 'EVENT'}:${c.id}`, c]),
    );
    return rows.map((r) => ({ ...r, card: byKey.get(`${r.targetType}:${r.targetId}`) ?? null }));
  }

  async save(userId: string, dto: SaveDto, track = true) {
    const existing = await this.prisma.savedItem.findUnique({
      where: {
        userId_targetType_targetId: { userId, targetType: dto.targetType, targetId: dto.targetId },
      },
    });
    if (existing) return existing;
    const limit = await this.subscriptions.entitlement<number>(
      { type: 'USER', id: userId },
      ENTITLEMENTS.PLANNER_SAVED_LIMIT,
    );
    if (
      typeof limit === 'number' &&
      (await this.prisma.savedItem.count({ where: { userId } })) >= limit
    ) {
      throw new ForbiddenException({
        code: 'SAVED_LIMIT',
        message: `You can save up to ${limit} items`,
        details: { limit },
      });
    }
    const t = await this.target(dto);
    const item = await this.prisma.savedItem.upsert({
      where: {
        userId_targetType_targetId: { userId, targetType: dto.targetType, targetId: dto.targetId },
      },
      create: { userId, ...dto },
      update: {},
    });
    if (track) await this.analytics.track({ type: AnalyticsType.SAVE, userId, ...t });
    return item;
  }

  async remove(userId: string, dto: SaveDto) {
    await this.prisma.savedItem.deleteMany({
      where: { userId, targetType: dto.targetType, targetId: dto.targetId },
    });
  }

  /** Merges guest saves after login; invalid targets are skipped. */
  async sync(userId: string, items: SaveDto[]) {
    let synced = 0;
    for (const i of items) {
      try {
        await this.save(userId, i);
        synced++;
      } catch {
        /* skip missing targets / limits */
      }
    }
    return { synced, items: await this.list(userId) };
  }
}
