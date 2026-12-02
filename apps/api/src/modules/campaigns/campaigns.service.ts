import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { ENTITLEMENTS } from '@vybe/shared';
import { PrismaService } from '../../infra/prisma.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import type { CampaignDto, Placement, UpdateCampaignDto } from './dto/campaign.dto';

/** Paid placements. Always surfaced as `featured: true` («ویژه»); never touch organic ranking. */
@Injectable()
export class CampaignsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  /** Business ids with a live campaign for a placement (stable order: oldest start first). */
  async activeBusinessIds(
    placement: Placement,
    cityId: string,
    categoryId?: string,
    now = new Date(),
  ): Promise<string[]> {
    const rows = await this.prisma.campaign.findMany({
      where: {
        placement,
        cityId,
        active: true,
        startsAt: { lte: now },
        endsAt: { gt: now },
        ...(categoryId ? { OR: [{ categoryId }, { categoryId: null }] } : {}),
      },
      orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
      select: { businessId: true },
    });
    return [...new Set(rows.map((r) => r.businessId))];
  }

  list() {
    return this.prisma.campaign.findMany({
      orderBy: { startsAt: 'desc' },
      include: { business: { select: { name: true, slug: true } } },
      take: 200,
    });
  }

  async create(dto: CampaignDto) {
    if (new Date(dto.endsAt) <= new Date(dto.startsAt))
      throw new BadRequestException('endsAt must be after startsAt');
    const slots = await this.subscriptions.entitlement<number>(
      { type: 'BUSINESS', id: dto.businessId },
      ENTITLEMENTS.BIZ_FEATURED_SLOTS,
    );
    const running = await this.prisma.campaign.count({
      where: {
        businessId: dto.businessId,
        active: true,
        endsAt: { gt: new Date(dto.startsAt) },
        startsAt: { lt: new Date(dto.endsAt) },
      },
    });
    if (typeof slots !== 'number' || running >= slots) {
      throw new ForbiddenException({
        code: 'NO_FEATURED_SLOTS',
        message: 'This business plan has no free featured slots',
        details: { slots: slots ?? 0, running },
      });
    }
    return this.prisma.campaign.create({ data: dto });
  }

  update(id: string, dto: UpdateCampaignDto) {
    return this.prisma.campaign.update({ where: { id }, data: dto });
  }
}
