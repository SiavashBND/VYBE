import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BusinessStatus, PriceLevel, Prisma, Role } from '@prisma/client';
import type { AuthUser } from '../../common/auth/auth.types';
import type { LatLng } from '../../common/geo';
import { shortId, slugify } from '../../common/slug';
import { isValidHours } from '../../common/time';
import { PrismaService } from '../../infra/prisma.service';
import { CategoriesService } from '../categories/categories.service';
import { CitiesService } from '../cities/cities.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { UsersService } from '../users/users.service';
import type {
  AdminListBusinessesQuery,
  CreateBusinessDto,
  UpdateBusinessDto,
} from './dto/business.dto';

export const LIST_INCLUDE = {
  category: { select: { slug: true, name: true, icon: true } },
  area: { select: { name: true } },
} satisfies Prisma.BusinessInclude;
export type BusinessListRow = Prisma.BusinessGetPayload<{ include: typeof LIST_INCLUDE }>;

export interface BusinessSearch {
  cityId: string;
  q?: string;
  categoryId?: string;
  areaId?: string;
  priceLevels?: PriceLevel[];
  tags?: string[];
  near?: LatLng;
  offset: number;
  limit: number;
}

const PUBLIC_WHERE: Prisma.BusinessWhereInput = {
  status: BusinessStatus.APPROVED,
  deletedAt: null,
  category: { enabled: true },
};

/** Supply side: business profiles. Owners edit their own; admins moderate. */
@Injectable()
export class BusinessesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly categories: CategoriesService,
    private readonly cities: CitiesService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  private async uniqueSlug(name: string): Promise<string> {
    const base = slugify(name) || 'place';
    let slug = base;
    while (await this.prisma.business.findUnique({ where: { slug }, select: { id: true } })) {
      slug = `${base}-${shortId()}`;
    }
    return slug;
  }

  async create(owner: AuthUser, dto: CreateBusinessDto) {
    await this.categories.byId(dto.categoryId);
    const city = await this.cities.byId(dto.cityId);
    if (dto.areaId) await this.cities.assertArea(city.id, dto.areaId);
    const business = await this.prisma.business.create({
      data: {
        name: dto.name,
        description: dto.description,
        slug: await this.uniqueSlug(dto.name),
        ownerId: owner.id,
        categoryId: dto.categoryId,
        cityId: dto.cityId,
        areaId: dto.areaId,
      },
    });
    await this.users.promoteToBusinessOwner(owner.id);
    return business;
  }

  mine(ownerId: string) {
    return this.prisma.business.findMany({
      where: { ownerId, deletedAt: null },
      include: LIST_INCLUDE,
      orderBy: { createdAt: 'asc' },
    });
  }

  /** Loads a business the user may manage (owner or admin). */
  async getOwned(id: string, user: AuthUser) {
    const b = await this.prisma.business.findFirst({
      where: { id, deletedAt: null },
      include: {
        ...LIST_INCLUDE,
        city: { select: { slug: true, name: true } },
        gallery: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!b) throw new NotFoundException('Business not found');
    if (b.ownerId !== user.id && user.role !== Role.ADMIN) {
      const role = await this.users.roleOf(user.id);
      if (role !== Role.ADMIN) throw new ForbiddenException('Not your business');
    }
    return b;
  }

  async update(id: string, user: AuthUser, dto: UpdateBusinessDto) {
    const b = await this.getOwned(id, user);
    if (dto.openingHours !== undefined && !isValidHours(dto.openingHours)) {
      throw new BadRequestException({
        code: 'INVALID_HOURS',
        message: 'openingHours must be {sat:[["09:00","23:00"]],...}',
      });
    }
    if (dto.categoryId) await this.categories.byId(dto.categoryId);
    if (dto.areaId) await this.cities.assertArea(b.cityId, dto.areaId);
    return this.prisma.business.update({
      where: { id },
      data: { ...dto, openingHours: dto.openingHours as Prisma.InputJsonValue | undefined },
      include: LIST_INCLUDE,
    });
  }

  async setCover(id: string, coverUrl: string, coverBlurhash: string | null) {
    await this.prisma.business.update({ where: { id }, data: { coverUrl, coverBlurhash } });
  }

  // --- public reads (used by discovery / passport / planner) ---

  async publicBySlug(slug: string) {
    const b = await this.prisma.business.findFirst({
      where: { ...PUBLIC_WHERE, slug },
      include: {
        ...LIST_INCLUDE,
        city: { select: { slug: true, name: true } },
        gallery: { orderBy: { createdAt: 'desc' }, take: 20 },
        services: { where: { active: true }, orderBy: { title: 'asc' } },
      },
    });
    if (!b) throw new NotFoundException('Place not found');
    const { qrToken: _qr, ownerId: _o, ...rest } = b;
    return rest;
  }

  async approvedByQr(qrToken: string) {
    const b = await this.prisma.business.findFirst({
      where: { ...PUBLIC_WHERE, qrToken },
      include: LIST_INCLUDE,
    });
    if (!b)
      throw new NotFoundException({ code: 'INVALID_QR', message: 'This QR code is not valid' });
    return b;
  }

  byIds(ids: string[]): Promise<BusinessListRow[]> {
    if (!ids.length) return Promise.resolve([]);
    return this.prisma.business.findMany({
      where: { ...PUBLIC_WHERE, id: { in: ids } },
      include: LIST_INCLUDE,
    });
  }

  async exists(id: string): Promise<boolean> {
    return (await this.prisma.business.count({ where: { ...PUBLIC_WHERE, id } })) > 0;
  }

  /**
   * Organic search. Order: text relevance (trigram) when q is given, then distance when
   * `near` is given, then newest. Paid status is never part of this query.
   */
  async search(s: BusinessSearch): Promise<BusinessListRow[]> {
    const conds: Prisma.Sql[] = [
      Prisma.sql`b."status" = 'APPROVED'`,
      Prisma.sql`b."deletedAt" IS NULL`,
      Prisma.sql`c."enabled" = true`,
      Prisma.sql`b."cityId" = ${s.cityId}`,
    ];
    if (s.categoryId) conds.push(Prisma.sql`b."categoryId" = ${s.categoryId}`);
    if (s.areaId) conds.push(Prisma.sql`b."areaId" = ${s.areaId}`);
    if (s.priceLevels?.length) {
      conds.push(Prisma.sql`b."priceLevel"::text IN (${Prisma.join(s.priceLevels)})`);
    }
    if (s.tags?.length) conds.push(Prisma.sql`b."tags" @> ${s.tags}::text[]`);
    const q = s.q?.trim();
    if (q) {
      const like = `%${q}%`;
      conds.push(
        Prisma.sql`(b."name" % ${q} OR b."name" ILIKE ${like} OR b."description" ILIKE ${like} OR ${q} = ANY(b."tags"))`,
      );
    }
    const order: Prisma.Sql[] = [];
    if (q) {
      order.push(
        Prisma.sql`greatest(similarity(b."name", ${q}), CASE WHEN b."name" ILIKE ${`%${q}%`} THEN 0.6 ELSE 0 END) DESC`,
      );
    }
    if (s.near) {
      order.push(Prisma.sql`CASE WHEN b."lat" IS NULL THEN 1e9 ELSE
          ((b."lat" - ${s.near.lat})^2 + ((b."lng" - ${s.near.lng}) * cos(radians(${s.near.lat})))^2) END ASC`);
    }
    order.push(Prisma.sql`b."createdAt" DESC`, Prisma.sql`b."id" ASC`);
    const rows = await this.prisma.$queryRaw<Array<{ id: string }>>`
      SELECT b."id" FROM "Business" b JOIN "Category" c ON c."id" = b."categoryId"
      WHERE ${Prisma.join(conds, ' AND ')}
      ORDER BY ${Prisma.join(order, ', ')}
      LIMIT ${s.limit} OFFSET ${s.offset}`;
    const byId = new Map((await this.byIds(rows.map((r) => r.id))).map((b) => [b.id, b]));
    return rows.map((r) => byId.get(r.id)).filter((b): b is BusinessListRow => Boolean(b));
  }

  /** Candidates for the quick filter (city + tags + budget), unordered. */
  candidates(
    cityId: string,
    opts: { tags?: string[]; maxPrice?: PriceLevel },
  ): Promise<BusinessListRow[]> {
    const levels: PriceLevel[] = ['LOW', 'MID', 'HIGH'];
    const allowed = opts.maxPrice ? levels.slice(0, levels.indexOf(opts.maxPrice) + 1) : undefined;
    return this.prisma.business.findMany({
      where: {
        ...PUBLIC_WHERE,
        cityId,
        ...(opts.tags?.length ? { tags: { hasEvery: opts.tags } } : {}),
        ...(allowed ? { OR: [{ priceLevel: { in: allowed } }, { priceLevel: null }] } : {}),
      },
      include: LIST_INCLUDE,
      take: 300,
    });
  }

  // --- admin ---
  adminList(q: AdminListBusinessesQuery) {
    return this.prisma.business.findMany({
      where: {
        deletedAt: null,
        status: q.status,
        ...(q.q ? { name: { contains: q.q, mode: 'insensitive' } } : {}),
      },
      include: {
        ...LIST_INCLUDE,
        owner: { select: { phone: true, name: true } },
        city: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  async setStatus(id: string, status: BusinessStatus, foundingPartner?: boolean) {
    const b = await this.prisma.business.findUnique({ where: { id } });
    if (!b) throw new NotFoundException();
    const updated = await this.prisma.business.update({
      where: { id },
      data: {
        status,
        ...(foundingPartner !== undefined ? { isFoundingPartner: foundingPartner } : {}),
      },
    });
    if (status === BusinessStatus.APPROVED && foundingPartner && !b.isFoundingPartner) {
      await this.subscriptions.grantFoundingPartner(id);
    }
    return updated;
  }

  countByStatus() {
    return this.prisma.business.groupBy({
      by: ['status'],
      where: { deletedAt: null },
      _count: { _all: true },
    });
  }
}
