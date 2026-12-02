import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AnalyticsType, Prisma, Visibility } from '@prisma/client';
import { FLAGS } from '@vybe/shared';
import { decodeCursor, page } from '../../common/pagination';
import { PrismaService } from '../../infra/prisma.service';
import { AnalyticsService } from '../analytics/analytics.service';
import { BusinessesService } from '../businesses/businesses.service';
import { CategoriesService } from '../categories/categories.service';
import { EventsService } from '../events/events.service';
import { FlagsService } from '../flags/flags.service';
import { MediaService } from '../media/media.service';
import { CardService } from './card.service';
import { CheckInService } from './checkin.service';
import type { CreatePassportEntryDto, UpdatePassportEntryDto } from './dto/passport.dto';
import { StampsService } from './stamps.service';

const ENTRY_INCLUDE = {
  category: { select: { slug: true, name: true, icon: true } },
  business: { select: { id: true, slug: true, name: true, coverUrl: true } },
  event: { select: { id: true, title: true } },
} satisfies Prisma.PassportEntryInclude;

/** A check-in can be turned into a verified entry within this window. */
const CHECKIN_LOG_WINDOW_MS = 48 * 3600_000;

@Injectable()
export class PassportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly checkins: CheckInService,
    private readonly businesses: BusinessesService,
    private readonly events: EventsService,
    private readonly categories: CategoriesService,
    private readonly media: MediaService,
    private readonly stamps: StampsService,
    private readonly cards: CardService,
    private readonly analytics: AnalyticsService,
    private readonly flags: FlagsService,
  ) {}

  async list(userId: string, cursor?: string, limit = 20) {
    const offset = decodeCursor(cursor);
    const rows = await this.prisma.passportEntry.findMany({
      where: { userId },
      include: ENTRY_INCLUDE,
      orderBy: [{ happenedAt: 'desc' }, { id: 'desc' }],
      skip: offset,
      take: limit + 1,
    });
    return page(rows, offset, limit);
  }

  async get(userId: string, id: string) {
    const e = await this.prisma.passportEntry.findFirst({
      where: { id, userId },
      include: ENTRY_INCLUDE,
    });
    if (!e) throw new NotFoundException('Entry not found');
    return e;
  }

  /**
   * Logs an experience. With `checkInId` the entry is verified (and may carry a rating);
   * without, rating is refused — reviews/ratings only after a verified QR check-in.
   */
  async create(userId: string, dto: CreatePassportEntryDto) {
    let businessId = dto.businessId;
    let categoryId = dto.categoryId;
    let title = dto.title;
    let verified = false;
    let happenedAt = dto.happenedAt ? new Date(dto.happenedAt) : new Date();

    if (dto.checkInId) {
      const ci = await this.checkins.ownCheckIn(userId, dto.checkInId);
      if (!ci)
        throw new NotFoundException({ code: 'CHECKIN_NOT_FOUND', message: 'Check-in not found' });
      if (ci.passport)
        throw new BadRequestException({
          code: 'CHECKIN_USED',
          message: 'Already logged',
          details: { entryId: ci.passport.id },
        });
      if (Date.now() - ci.createdAt.getTime() > CHECKIN_LOG_WINDOW_MS) {
        throw new BadRequestException({
          code: 'CHECKIN_TOO_OLD',
          message: 'This check-in is too old to log',
        });
      }
      const [b] = await this.businesses.byIds([ci.businessId]);
      if (!b) throw new NotFoundException('Place not found');
      businessId = b.id;
      categoryId = b.categoryId;
      title = title ?? b.name;
      verified = true;
      happenedAt = ci.createdAt;
    } else {
      if (dto.rating !== undefined) {
        throw new BadRequestException({
          code: 'RATING_REQUIRES_CHECKIN',
          message: 'Rating is only allowed after a QR check-in',
        });
      }
      if (businessId) {
        const [b] = await this.businesses.byIds([businessId]);
        if (!b) throw new NotFoundException('Place not found');
        categoryId = categoryId ?? b.categoryId;
        title = title ?? b.name;
      }
      if (dto.eventId) {
        const e = await this.events.publicById(dto.eventId).catch(() => null);
        if (!e) throw new NotFoundException('Event not found');
        categoryId = categoryId ?? e.categoryId;
        title = title ?? e.title;
      }
    }
    if (!categoryId)
      throw new BadRequestException({
        code: 'CATEGORY_REQUIRED',
        message: 'categoryId is required',
      });
    if (!title)
      throw new BadRequestException({ code: 'TITLE_REQUIRED', message: 'title is required' });
    await this.categories.byId(categoryId);

    const entry = await this.prisma.passportEntry.create({
      data: {
        userId,
        businessId,
        eventId: dto.eventId,
        categoryId,
        title,
        note: dto.note,
        rating: verified ? dto.rating : null,
        checkInId: verified ? dto.checkInId : null,
        verified,
        visibility: dto.visibility,
        happenedAt,
      },
      include: ENTRY_INCLUDE,
    });
    if (await this.flags.isEnabled(FLAGS.STAMPS, { userId })) await this.stamps.enqueue(userId);
    return entry;
  }

  async update(userId: string, id: string, dto: UpdatePassportEntryDto) {
    const e = await this.get(userId, id);
    if (dto.rating !== undefined && !e.verified) {
      throw new BadRequestException({
        code: 'RATING_REQUIRES_CHECKIN',
        message: 'Rating is only allowed after a QR check-in',
      });
    }
    return this.prisma.passportEntry.update({ where: { id }, data: dto, include: ENTRY_INCLUDE });
  }

  async remove(userId: string, id: string) {
    await this.get(userId, id);
    await this.prisma.passportEntry.delete({ where: { id } });
  }

  async setPhoto(userId: string, id: string, key: string) {
    this.media.assertOwnUpload(userId, key);
    await this.get(userId, id);
    const img = await this.media.processImage(key);
    return this.prisma.passportEntry.update({
      where: { id },
      data: { photoUrl: img.variants['1440'] ?? img.url },
      include: ENTRY_INCLUDE,
    });
  }

  async stats(userId: string) {
    const [cats, grouped, verified, week] = await Promise.all([
      this.categories.list(),
      this.prisma.passportEntry.groupBy({
        by: ['categoryId'],
        where: { userId },
        _count: { _all: true },
      }),
      this.prisma.passportEntry.count({ where: { userId, verified: true } }),
      this.prisma.passportEntry.count({
        where: { userId, happenedAt: { gte: new Date(Date.now() - 7 * 86400_000) } },
      }),
    ]);
    const byCat = new Map(grouped.map((g) => [g.categoryId, g._count._all]));
    const total = grouped.reduce((s, g) => s + g._count._all, 0);
    return {
      total,
      verified,
      thisWeek: week,
      categories: cats.map((c) => ({
        slug: c.slug,
        name: c.name,
        icon: c.icon,
        count: byCat.get(c.id) ?? 0,
      })),
    };
  }

  async card(userId: string, id: string, format: 'story' | 'square') {
    const e = await this.get(userId, id);
    const [user, total] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: userId }, select: { name: true } }),
      this.prisma.passportEntry.count({ where: { userId, happenedAt: { lte: e.happenedAt } } }),
    ]);
    const png = await this.cards.render(
      {
        title: e.title,
        placeName: e.business?.name ?? e.event?.title ?? null,
        categoryName: e.category.name,
        happenedAt: e.happenedAt,
        verified: e.verified,
        note: e.note,
        rating: e.rating,
        photo: await this.cards.photoFromUrl(e.photoUrl),
        userName: user?.name ?? null,
        totalExperiences: total,
      },
      format,
    );
    await this.analytics.track({
      type: AnalyticsType.SHARE_CARD,
      userId,
      businessId: e.businessId ?? undefined,
    });
    return png;
  }

  /** Public profile highlights: only PUBLIC entries. */
  async publicHighlights(userId: string) {
    const [entries, stamps, total] = await Promise.all([
      this.prisma.passportEntry.findMany({
        where: { userId, visibility: Visibility.PUBLIC },
        include: ENTRY_INCLUDE,
        orderBy: { happenedAt: 'desc' },
        take: 12,
      }),
      this.stamps.progress(userId),
      this.prisma.passportEntry.count({ where: { userId, visibility: Visibility.PUBLIC } }),
    ]);
    return {
      experiences: total,
      highlights: entries.map(({ note: _n, ...e }) => e),
      stamps: stamps.filter((s) => s.earned),
    };
  }

  /** North-star: experiences logged per week (verified by QR check-in). */
  countVerifiedSince(since: Date) {
    return this.prisma.passportEntry.count({
      where: { verified: true, createdAt: { gte: since } },
    });
  }

  async assertOwner(userId: string, id: string) {
    const e = await this.prisma.passportEntry.findUnique({
      where: { id },
      select: { userId: true },
    });
    if (!e) throw new NotFoundException();
    if (e.userId !== userId) throw new ForbiddenException();
  }
}
