import { Injectable } from '@nestjs/common';
import type { DiscoveryCard } from '@vybe/shared';
import { distanceKm, LatLng } from '../../common/geo';
import { minutesOpenFrom, OpeningHours } from '../../common/time';
import type { BusinessListRow } from '../businesses/businesses.service';
import type { EventRow } from '../events/events.service';
import { CheckInService } from '../passport/checkin.service';

/** Builds DiscoveryCards; adds real weekly visitor counts and distance. */
@Injectable()
export class CardsService {
  constructor(private readonly checkins: CheckInService) {}

  async businesses(
    rows: BusinessListRow[],
    near?: LatLng,
    now = new Date(),
  ): Promise<DiscoveryCard[]> {
    const visitors = await this.checkins.weeklyVisitors(rows.map((r) => r.id));
    return rows.map((b) => ({
      type: 'business',
      id: b.id,
      slug: b.slug,
      title: b.name,
      coverUrl: b.coverUrl,
      coverBlurhash: b.coverBlurhash,
      category: b.category,
      area: b.area?.name ?? null,
      distanceKm:
        near && b.lat != null && b.lng != null
          ? round1(distanceKm(near, { lat: b.lat, lng: b.lng }))
          : null,
      priceLevel: b.priceLevel,
      priceFrom: null,
      startsAt: null,
      openForMin: b.openingHours ? minutesOpenFrom(b.openingHours as OpeningHours, now) : null,
      weeklyVisitors: visitors.get(b.id) ?? 0,
      featured: false,
    }));
  }

  events(rows: EventRow[], near?: LatLng): DiscoveryCard[] {
    return rows.map((e) => ({
      type: 'event',
      id: e.id,
      slug: null,
      title: e.title,
      coverUrl: e.coverUrl,
      coverBlurhash: null,
      category: e.category,
      area: e.area?.name ?? null,
      distanceKm:
        near && e.lat != null && e.lng != null
          ? round1(distanceKm(near, { lat: e.lat, lng: e.lng }))
          : null,
      priceLevel: null,
      priceFrom: e.priceFrom,
      startsAt: e.startsAt.toISOString(),
      openForMin: null,
      weeklyVisitors: 0,
      featured: false,
    }));
  }
}

const round1 = (n: number) => Math.round(n * 10) / 10;
