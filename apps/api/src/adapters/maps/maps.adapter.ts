export interface GeoPoint {
  lat: number;
  lng: number;
}
export interface MapsAdapter {
  geocode(address: string): Promise<GeoPoint | null>;
  reverseGeocode(point: GeoPoint): Promise<string | null>;
  staticMapUrl(point: GeoPoint, opts?: { width?: number; height?: number; zoom?: number }): string;
}
export const MAPS_ADAPTER = Symbol('MAPS_ADAPTER');
