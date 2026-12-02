import type { GeoPoint, MapsAdapter } from './maps.adapter';

/** Dev provider: no network. Returns a fixed point (central Tehran) and an OSM link. */
export class FakeMapsProvider implements MapsAdapter {
  async geocode(): Promise<GeoPoint | null> {
    return { lat: 35.6997, lng: 51.338 };
  }
  async reverseGeocode(p: GeoPoint): Promise<string | null> {
    return `${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}`;
  }
  staticMapUrl(p: GeoPoint): string {
    return `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=16/${p.lat}/${p.lng}`;
  }
}
