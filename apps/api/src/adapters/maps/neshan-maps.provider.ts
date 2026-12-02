import type { GeoPoint, MapsAdapter } from './maps.adapter';

type FetchFn = typeof fetch;

/** Neshan maps (https://platform.neshan.org). */
export class NeshanMapsProvider implements MapsAdapter {
  constructor(
    private readonly apiKey: string,
    private readonly staticKey: string | undefined,
    private readonly fetchFn: FetchFn = fetch,
  ) {}

  async geocode(address: string): Promise<GeoPoint | null> {
    const url = new URL('https://api.neshan.org/v6/geocoding');
    url.searchParams.set('address', address);
    const res = await this.fetchFn(url, { headers: { 'Api-Key': this.apiKey } });
    if (!res.ok) return null;
    const body = (await res.json()) as { location?: { x: number; y: number } };
    return body.location ? { lat: body.location.y, lng: body.location.x } : null;
  }

  async reverseGeocode(p: GeoPoint): Promise<string | null> {
    const url = new URL('https://api.neshan.org/v5/reverse');
    url.searchParams.set('lat', String(p.lat));
    url.searchParams.set('lng', String(p.lng));
    const res = await this.fetchFn(url, { headers: { 'Api-Key': this.apiKey } });
    if (!res.ok) return null;
    const body = (await res.json()) as { formatted_address?: string };
    return body.formatted_address ?? null;
  }

  staticMapUrl(p: GeoPoint, opts: { width?: number; height?: number; zoom?: number } = {}): string {
    const url = new URL('https://api.neshan.org/v4/static');
    url.searchParams.set('key', this.staticKey ?? this.apiKey);
    url.searchParams.set('type', 'standard-night');
    url.searchParams.set('zoom', String(opts.zoom ?? 16));
    url.searchParams.set('center', `${p.lat},${p.lng}`);
    url.searchParams.set('width', String(opts.width ?? 600));
    url.searchParams.set('height', String(opts.height ?? 300));
    url.searchParams.set('marker', 'red');
    return url.toString();
  }
}
