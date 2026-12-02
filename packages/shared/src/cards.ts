/** Compact item shown in discovery lists, saved items and home sections. */
export interface DiscoveryCard {
  type: 'business' | 'event';
  id: string;
  /** Business slug (place page) — events link by id. */
  slug: string | null;
  title: string;
  coverUrl: string | null;
  coverBlurhash: string | null;
  category: { slug: string; name: string; icon: string | null };
  area: string | null;
  distanceKm: number | null;
  priceLevel: 'LOW' | 'MID' | 'HIGH' | null;
  priceFrom: number | null;
  startsAt: string | null;
  /** Minutes the place stays open from now (businesses); null when unknown. */
  openForMin: number | null;
  /** Real check-ins in the last 7 days (social proof; never faked). */
  weeklyVisitors: number;
  /** Paid placement. UI must show the «ویژه» label. */
  featured: boolean;
}
