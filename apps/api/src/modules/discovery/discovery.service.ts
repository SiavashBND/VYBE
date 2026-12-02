import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AnalyticsType, Companion, Prisma } from '@prisma/client';
import { COMPANION_TAGS, DiscoveryCard } from '@vybe/shared';
import { LatLng, parseNear } from '../../common/geo';
import { decodeCursor, page } from '../../common/pagination';
import { addDays, minutesOpenFrom, OpeningHours, tehranClock } from '../../common/time';
import { PrismaService } from '../../infra/prisma.service';
import { RedisService } from '../../infra/redis.service';
import { AnalyticsService } from '../analytics/analytics.service';
import { BusinessesService } from '../businesses/businesses.service';
import { CampaignsService } from '../campaigns/campaigns.service';
import { CategoriesService } from '../categories/categories.service';
import { CitiesService } from '../cities/cities.service';
import { EventsService } from '../events/events.service';
import { CheckInService } from '../passport/checkin.service';
import { CardsService } from './cards.service';
import type {
  HomeSectionDto,
  NowQuery,
  SearchQuery,
  UpdateHomeSectionDto,
} from './dto/discovery.dto';
import { injectFeatured } from './ranking';

export const HOME_PICKS = 7;
export const NOW_MAX = 7;

type SectionItem = { targetType: 'BUSINESS' | 'EVENT'; targetId: string };

/** Read side for users: home, search, quick filter, place & event pages. */
@Injectable()
export class DiscoveryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cities: CitiesService,
    private readonly categories: CategoriesService,
    private readonly businesses: BusinessesService,
    private readonly events: EventsService,
    private readonly campaigns: CampaignsService,
    private readonly cards: CardsService,
    private readonly checkins: CheckInService,
    private readonly analytics: AnalyticsService,
    private readonly redis: RedisService,
  ) {}

  /** Short-lived cache for anonymous home payloads (p95 target < 200ms). */
  private async cached<T>(key: string, ttlSec: number, fn: () => Promise<T>): Promise<T> {
    try {
      await this.redis.ensureConnected();
      const hit = await this.redis.client.get(key);
      if (hit) return JSON.parse(hit) as T;
    } catch {
      return fn();
    }
    const v = await fn();
    await this.redis.client.set(key, JSON.stringify(v), 'EX', ttlSec).catch(() => undefined);
    return v;
  }

  private async resolveItems(items: SectionItem[], near?: LatLng): Promise<DiscoveryCard[]> {
    const bIds = items.filter((i) => i.targetType === 'BUSINESS').map((i) => i.targetId);
    const eIds = items.filter((i) => i.targetType === 'EVENT').map((i) => i.targetId);
    const [bs, es] = await Promise.all([this.businesses.byIds(bIds), this.events.byIds(eIds)]);
    const cards = new Map<string, DiscoveryCard>();
    for (const c of await this.cards.businesses(bs, near)) cards.set(`BUSINESS:${c.id}`, c);
    for (const c of this.cards.events(es, near)) cards.set(`EVENT:${c.id}`, c);
    return items
      .map((i) => cards.get(`${i.targetType}:${i.targetId}`))
      .filter((c): c is DiscoveryCard => Boolean(c));
  }

  async cardsFor(items: SectionItem[]): Promise<DiscoveryCard[]> {
    return this.resolveItems(items);
  }

  /** Home: admin-curated sections (5–7 picks each) + labelled featured + this week. */
  async home(citySlug: string, nearRaw?: string) {
    // Location-specific homes are not cached (near_me changes per user).
    if (!parseNear(nearRaw))
      return this.cached(`cache:home:${citySlug}`, 30, () => this.buildHome(citySlug));
    return this.buildHome(citySlug, nearRaw);
  }

  private async buildHome(citySlug: string, nearRaw?: string) {
    const city = await this.cities.bySlug(citySlug);
    const near = parseNear(nearRaw);
    const now = new Date();
    const sections = await this.prisma.homeSection.findMany({
      where: { cityId: city.id, active: true },
      orderBy: { order: 'asc' },
    });

    const out: Array<{ id: string; title: string; type: string; items: DiscoveryCard[] }> = [];
    for (const s of sections) {
      let items: DiscoveryCard[] = [];
      if (s.type === 'curated_list') {
        items = await this.resolveItems(
          ((s.items as SectionItem[] | null) ?? []).slice(0, HOME_PICKS),
          near,
        );
      } else if (s.type === 'this_week') {
        items = this.cards.events(
          await this.events.between(city.id, now, addDays(now, 7), { limit: HOME_PICKS }),
          near,
        );
      } else if (s.type === 'near_me') {
        if (!near) continue;
        items = await this.cards.businesses(
          await this.businesses.search({ cityId: city.id, near, offset: 0, limit: HOME_PICKS }),
          near,
        );
      } else if (s.type === 'trending') {
        const ids = await this.analytics.trendingBusinessIds(addDays(now, -14), HOME_PICKS);
        items = await this.resolveItems(
          ids.map((id) => ({ targetType: 'BUSINESS', targetId: id })),
          near,
        );
      }
      if (items.length) out.push({ id: s.id, title: s.title, type: s.type, items });
    }

    const featuredIds = await this.campaigns.activeBusinessIds('home_featured', city.id);
    const featured = (
      await this.cards.businesses(await this.businesses.byIds(featuredIds.slice(0, 2)), near)
    ).map((c) => ({
      ...c,
      featured: true,
    }));
    return { city: { slug: city.slug, name: city.name }, featured, sections: out };
  }

  private dateRange(date: string | undefined, now: Date): [Date, Date] {
    if (!date) return [now, addDays(now, 30)];
    const startOfTehranDay = (d: Date) =>
      new Date(
        d.getTime() -
          tehranClock(d).minutes * 60_000 -
          (d.getUTCSeconds() * 1000 + d.getUTCMilliseconds()),
      );
    const today = startOfTehranDay(now);
    if (date === 'today') return [now, addDays(today, 1)];
    if (date === 'tomorrow') return [addDays(today, 1), addDays(today, 2)];
    if (date === 'weekend') {
      // Iranian weekend: Thursday evening + Friday.
      const { day } = tehranClock(now);
      const toThu = (['thu', 'fri', 'sat', 'sun', 'mon', 'tue', 'wed'] as const).indexOf(day);
      const thu = addDays(today, toThu === 0 || toThu === 1 ? -toThu : 7 - toThu);
      return [new Date(Math.max(now.getTime(), thu.getTime())), addDays(thu, 2)];
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      const d = new Date(`${date}T00:00:00+03:30`);
      return [d, addDays(d, 1)];
    }
    throw new BadRequestException({
      code: 'INVALID_DATE',
      message: 'date must be today|tomorrow|weekend|YYYY-MM-DD',
    });
  }

  /** Search with filters. Featured (category_top) are injected on the first page only. */
  async search(q: SearchQuery) {
    const city = await this.cities.bySlug(q.city);
    const near = parseNear(q.near);
    const category = q.category ? await this.categories.bySlug(q.category) : undefined;
    const area = q.area
      ? (await this.cities.areas(q.city)).find((a) => a.slug === q.area)
      : undefined;
    const limit = q.limit ?? 20;
    const offset = decodeCursor(q.cursor);

    if (q.type === 'events') {
      const [from, to] = this.dateRange(q.date, new Date());
      const rows = await this.events.between(city.id, from, to, {
        categoryId: category?.id,
        areaId: area?.id,
        q: q.q,
        limit: limit + 1,
        offset,
      });
      return page(this.cards.events(rows, near), offset, limit);
    }

    const rows = await this.businesses.search({
      cityId: city.id,
      q: q.q,
      categoryId: category?.id,
      areaId: area?.id,
      priceLevels: q.price,
      near,
      offset,
      limit: limit + 1,
    });
    const result = page(await this.cards.businesses(rows, near), offset, limit);
    if (offset === 0 && !q.q) {
      const ids = await this.campaigns.activeBusinessIds('category_top', city.id, category?.id);
      const featured = await this.cards.businesses(
        await this.businesses.byIds(ids.slice(0, 1)),
        near,
      );
      result.items = injectFeatured(result.items, featured);
    }
    return result;
  }

  /**
   * «الان چی کار کنم؟» — what can I do in the next `minutes`: places open long enough and
   * events starting soon, matching companion & budget. Max 7, nearest/most visited first.
   */
  async now(q: NowQuery): Promise<DiscoveryCard[]> {
    const city = await this.cities.bySlug(q.city);
    const near = parseNear(q.near);
    const minutes = q.minutes ?? 180;
    const now = new Date();
    const tags = q.companion ? [COMPANION_TAGS[q.companion as Companion].tag] : undefined;
    const minOpen = Math.min(60, minutes);

    const places = (
      await this.cards.businesses(
        await this.businesses.candidates(city.id, { tags, maxPrice: q.budget }),
        near,
        now,
      )
    ).filter((c) => (c.openForMin ?? 0) >= minOpen);
    const evRows = await this.events.between(
      city.id,
      now,
      new Date(now.getTime() + minutes * 60_000),
      { tags, limit: 20 },
    );
    const budgetMax = q.budget
      ? { LOW: 300_000, MID: 1_000_000, HIGH: Infinity }[q.budget]
      : Infinity;
    const events = this.cards.events(evRows, near).filter((e) => (e.priceFrom ?? 0) <= budgetMax);

    const score = (c: DiscoveryCard) =>
      (c.distanceKm ?? 5) - Math.min(c.weeklyVisitors, 20) * 0.15 - (c.type === 'event' ? 1 : 0);
    return [...places, ...events]
      .sort((a, b) => score(a) - score(b) || a.id.localeCompare(b.id))
      .slice(0, NOW_MAX);
  }

  async place(slug: string, viewer: { userId?: string; anonId?: string }) {
    const b = await this.businesses.publicBySlug(slug);
    const [visitors, upcoming] = await Promise.all([
      this.checkins.weeklyVisitors([b.id]),
      this.prisma.event.findMany({
        where: { businessId: b.id, status: 'PUBLISHED', startsAt: { gte: new Date() } },
        orderBy: { startsAt: 'asc' },
        take: 5,
        select: { id: true, title: true, startsAt: true, priceFrom: true, coverUrl: true },
      }),
    ]);
    await this.analytics.track({ type: AnalyticsType.VIEW_BUSINESS, businessId: b.id, ...viewer });
    return {
      ...b,
      weeklyVisitors: visitors.get(b.id) ?? 0,
      openForMin: b.openingHours
        ? minutesOpenFrom(b.openingHours as OpeningHours, new Date())
        : null,
      upcomingEvents: upcoming,
    };
  }

  async event(id: string, viewer: { userId?: string; anonId?: string }) {
    const e = await this.events.publicById(id);
    await this.analytics.track({
      type: AnalyticsType.VIEW_EVENT,
      eventId: e.id,
      businessId: e.businessId ?? undefined,
      ...viewer,
    });
    const { business, ...rest } = e;
    return {
      ...rest,
      business: business ? { id: business.id, slug: business.slug, name: business.name } : null,
      // Only show remaining capacity when the business set a real capacity.
      capacity: e.capacity,
    };
  }

  // --- admin: home sections ---
  listSections(cityId?: string) {
    return this.prisma.homeSection.findMany({
      where: { cityId },
      orderBy: [{ cityId: 'asc' }, { order: 'asc' }],
    });
  }
  createSection(dto: HomeSectionDto) {
    return this.prisma.homeSection.create({
      data: { ...dto, items: (dto.items ?? []) as Prisma.InputJsonValue },
    });
  }
  async updateSection(id: string, dto: UpdateHomeSectionDto) {
    const exists = await this.prisma.homeSection.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException();
    return this.prisma.homeSection.update({
      where: { id },
      data: { ...dto, items: dto.items as Prisma.InputJsonValue | undefined },
    });
  }
  deleteSection(id: string) {
    return this.prisma.homeSection.delete({ where: { id } });
  }
}
