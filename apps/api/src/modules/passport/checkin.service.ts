import { ConflictException, Injectable } from '@nestjs/common';
import { AnalyticsType } from '@prisma/client';
import { PrismaService } from '../../infra/prisma.service';
import { AnalyticsService } from '../analytics/analytics.service';
import { BusinessesService } from '../businesses/businesses.service';

export const CHECKIN_COOLDOWN_MS = 4 * 3600_000;

@Injectable()
export class CheckInService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly businesses: BusinessesService,
    private readonly analytics: AnalyticsService,
  ) {}

  /** Public preview of the place behind a QR (shown before login). */
  async preview(qrToken: string) {
    const b = await this.businesses.approvedByQr(qrToken);
    return {
      id: b.id,
      slug: b.slug,
      name: b.name,
      coverUrl: b.coverUrl,
      category: b.category,
      area: b.area?.name ?? null,
    };
  }

  /** One check-in per user per business per 4h. */
  async checkIn(userId: string, qrToken: string) {
    const b = await this.businesses.approvedByQr(qrToken);
    const last = await this.prisma.checkIn.findFirst({
      where: {
        userId,
        businessId: b.id,
        createdAt: { gt: new Date(Date.now() - CHECKIN_COOLDOWN_MS) },
      },
      orderBy: { createdAt: 'desc' },
      include: { passport: { select: { id: true } } },
    });
    if (last) {
      const retryAfterSec = Math.ceil(
        (last.createdAt.getTime() + CHECKIN_COOLDOWN_MS - Date.now()) / 1000,
      );
      throw new ConflictException({
        code: 'CHECKIN_COOLDOWN',
        message: 'You already checked in here recently',
        details: { retryAfterSec, checkInId: last.id, passportEntryId: last.passport?.id ?? null },
      });
    }
    const checkIn = await this.prisma.checkIn.create({ data: { userId, businessId: b.id } });
    await this.analytics.track({ type: AnalyticsType.CHECKIN, userId, businessId: b.id });
    return {
      checkIn: { id: checkIn.id, createdAt: checkIn.createdAt },
      business: {
        id: b.id,
        slug: b.slug,
        name: b.name,
        coverUrl: b.coverUrl,
        category: b.category,
        categoryId: b.categoryId,
      },
    };
  }

  async ownCheckIn(userId: string, id: string) {
    return this.prisma.checkIn.findFirst({
      where: { id, userId },
      include: { passport: { select: { id: true } } },
    });
  }

  /** Real social proof: distinct visitors with a check-in in the last 7 days. */
  async weeklyVisitors(businessIds: string[]): Promise<Map<string, number>> {
    if (!businessIds.length) return new Map();
    const rows = await this.prisma.checkIn.groupBy({
      by: ['businessId', 'userId'],
      where: {
        businessId: { in: businessIds },
        createdAt: { gt: new Date(Date.now() - 7 * 86400_000) },
      },
    });
    const out = new Map<string, number>();
    for (const r of rows) out.set(r.businessId, (out.get(r.businessId) ?? 0) + 1);
    return out;
  }

  countSince(since: Date) {
    return this.prisma.checkIn.count({ where: { createdAt: { gte: since } } });
  }
}
