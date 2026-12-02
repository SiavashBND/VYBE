import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EventStatus, Prisma } from '@prisma/client';
import type { AuthUser } from '../../common/auth/auth.types';
import { PrismaService } from '../../infra/prisma.service';
import { BusinessesService } from '../businesses/businesses.service';
import { CategoriesService } from '../categories/categories.service';
import { CitiesService } from '../cities/cities.service';
import type { AdminCreateEventDto, CreateEventDto, EventDto } from './dto/event.dto';

export const EVENT_INCLUDE = {
  category: { select: { slug: true, name: true, icon: true } },
  area: { select: { name: true } },
  business: { select: { id: true, slug: true, name: true, phone: true, status: true } },
} satisfies Prisma.EventInclude;
export type EventRow = Prisma.EventGetPayload<{ include: typeof EVENT_INCLUDE }>;

/** Published, not over, and (if owned) the business is approved. */
const visibleWhere = (now = new Date()): Prisma.EventWhereInput => ({
  status: EventStatus.PUBLISHED,
  category: { enabled: true },
  OR: [
    { endsAt: { gte: now } },
    { endsAt: null, startsAt: { gte: new Date(now.getTime() - 6 * 3600_000) } },
  ],
  AND: [{ OR: [{ businessId: null }, { business: { status: 'APPROVED', deletedAt: null } }] }],
});

@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly businesses: BusinessesService,
    private readonly categories: CategoriesService,
    private readonly cities: CitiesService,
  ) {}

  private validateDates(startsAt?: string, endsAt?: string) {
    if (startsAt && endsAt && new Date(endsAt) <= new Date(startsAt)) {
      throw new BadRequestException({
        code: 'INVALID_DATES',
        message: 'endsAt must be after startsAt',
      });
    }
  }

  async listForBusiness(businessId: string, user: AuthUser) {
    await this.businesses.getOwned(businessId, user);
    return this.prisma.event.findMany({
      where: { businessId },
      orderBy: { startsAt: 'desc' },
      include: EVENT_INCLUDE,
    });
  }

  /** New events wait for admin approval. */
  async create(businessId: string, user: AuthUser, dto: CreateEventDto) {
    const b = await this.businesses.getOwned(businessId, user);
    await this.categories.byId(dto.categoryId);
    this.validateDates(dto.startsAt, dto.endsAt);
    return this.prisma.event.create({
      data: {
        ...dto,
        businessId,
        cityId: b.cityId,
        areaId: dto.areaId ?? b.areaId,
        lat: dto.lat ?? b.lat,
        lng: dto.lng ?? b.lng,
        venueName: dto.venueName ?? b.name,
        status: EventStatus.PENDING,
      },
      include: EVENT_INCLUDE,
    });
  }

  /** Any edit by the owner sends the event back to review. */
  async update(businessId: string, id: string, user: AuthUser, dto: EventDto) {
    await this.businesses.getOwned(businessId, user);
    const e = await this.prisma.event.findFirst({ where: { id, businessId } });
    if (!e) throw new NotFoundException('Event not found');
    if (dto.categoryId) await this.categories.byId(dto.categoryId);
    this.validateDates(
      dto.startsAt ?? e.startsAt.toISOString(),
      dto.endsAt ?? e.endsAt?.toISOString(),
    );
    const status = e.status === EventStatus.CANCELLED ? e.status : EventStatus.PENDING;
    return this.prisma.event.update({
      where: { id },
      data: { ...dto, status },
      include: EVENT_INCLUDE,
    });
  }

  async cancel(businessId: string, id: string, user: AuthUser) {
    await this.businesses.getOwned(businessId, user);
    const res = await this.prisma.event.updateMany({
      where: { id, businessId },
      data: { status: EventStatus.CANCELLED },
    });
    if (!res.count) throw new NotFoundException('Event not found');
  }

  // --- public reads ---
  async publicById(id: string): Promise<EventRow> {
    const e = await this.prisma.event.findFirst({
      where: { id, ...visibleWhere() },
      include: EVENT_INCLUDE,
    });
    if (!e) throw new NotFoundException('Event not found');
    return e;
  }

  async exists(id: string): Promise<boolean> {
    return (await this.prisma.event.count({ where: { id, ...visibleWhere() } })) > 0;
  }

  byIds(ids: string[]): Promise<EventRow[]> {
    if (!ids.length) return Promise.resolve([]);
    return this.prisma.event.findMany({
      where: { id: { in: ids }, ...visibleWhere() },
      include: EVENT_INCLUDE,
    });
  }

  /** Upcoming events in a city between two instants (inclusive of ongoing). */
  between(
    cityId: string,
    from: Date,
    to: Date,
    opts: {
      categoryId?: string;
      areaId?: string;
      q?: string;
      tags?: string[];
      limit?: number;
      offset?: number;
    } = {},
  ) {
    return this.prisma.event.findMany({
      where: {
        ...visibleWhere(from),
        cityId,
        startsAt: { lte: to },
        categoryId: opts.categoryId,
        areaId: opts.areaId,
        ...(opts.tags?.length ? { tags: { hasEvery: opts.tags } } : {}),
        ...(opts.q ? { title: { contains: opts.q, mode: 'insensitive' } } : {}),
      },
      include: EVENT_INCLUDE,
      orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
      take: opts.limit ?? 50,
      skip: opts.offset ?? 0,
    });
  }

  // --- admin ---
  adminList(status?: EventStatus) {
    return this.prisma.event.findMany({
      where: { status },
      include: EVENT_INCLUDE,
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  async adminCreate(dto: AdminCreateEventDto) {
    await this.categories.byId(dto.categoryId);
    await this.cities.byId(dto.cityId);
    this.validateDates(dto.startsAt, dto.endsAt);
    return this.prisma.event.create({
      data: { ...dto, status: dto.status ?? EventStatus.PUBLISHED },
      include: EVENT_INCLUDE,
    });
  }

  setStatus(id: string, status: EventStatus) {
    return this.prisma.event.update({ where: { id }, data: { status }, include: EVENT_INCLUDE });
  }

  countPending() {
    return this.prisma.event.count({ where: { status: EventStatus.PENDING } });
  }
}
