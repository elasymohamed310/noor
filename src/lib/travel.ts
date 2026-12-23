/**
 * "You are in another city — update the prayer times?" — a suggestion, never a
 * silent change, and never a network call to work it out.
 */

export interface LatLng {
  lat: number;
  lng: number;
}

export interface NamedPlace extends LatLng {
  name: string;
}

/** Kilometres from one point to another (Haversine on a spherical Earth). */
export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** The nearest city in the offline list, and how far it is. */
export function nearestCity<T extends NamedPlace>(cities: readonly T[], pos: LatLng): { city: T; km: number } | null {
  let best: { city: T; km: number } | null = null;
  for (const city of cities) {
    const km = haversineKm(pos, city);
    if (!best || km < best.km) best = { city, km };
  }
  return best;
}

/** Beyond this many kilometres from the chosen city we offer to change it. */
export const TRAVEL_KM = 50;

export interface TravelSuggestion<T extends NamedPlace> {
  city: T;
  km: number;
  /** how far he is from the city currently set */
  fromCurrentKm: number;
}

/**
 * A suggestion to switch city, or null when there is nothing worth asking:
 * he is still near his city, or the nearest other city is not closer.
 */
export function travelSuggestion<T extends NamedPlace>(
  current: LatLng,
  pos: LatLng,
  cities: readonly T[],
  limitKm = TRAVEL_KM,
): TravelSuggestion<T> | null {
  const fromCurrentKm = haversineKm(pos, current);
  if (fromCurrentKm <= limitKm) return null;
  const nearest = nearestCity(cities, pos);
  if (!nearest) return null;
  if (nearest.km >= fromCurrentKm) return null;
  return { city: nearest.city, km: nearest.km, fromCurrentKm };
}
