import { describe, expect, it } from 'vitest';
import { TRAVEL_KM, haversineKm, nearestCity, travelSuggestion } from './travel';

const cairo = { name: 'القاهرة', lat: 30.0444, lng: 31.2357 };
const alex = { name: 'الإسكندرية', lat: 31.2001, lng: 29.9187 };
const aswan = { name: 'أسوان', lat: 24.0889, lng: 32.8998 };
const cities = [cairo, alex, aswan];

describe('travel suggestion', () => {
  it('measures real distances between cities', () => {
    expect(Math.round(haversineKm(cairo, alex))).toBeGreaterThan(170);
    expect(Math.round(haversineKm(cairo, alex))).toBeLessThan(190);
    expect(Math.round(haversineKm(cairo, aswan))).toBeGreaterThan(660);
    expect(Math.round(haversineKm(cairo, aswan))).toBeLessThan(700);
    expect(haversineKm(cairo, cairo)).toBe(0);
  });

  it('says nothing while he is still near his city', () => {
    expect(travelSuggestion(cairo, { lat: 30.05, lng: 31.24 }, cities)).toBeNull();
  });

  it('suggests the nearest city when he is far from the one he chose', () => {
    const s = travelSuggestion(cairo, { lat: 31.19, lng: 29.92 }, cities);
    expect(s?.city.name).toBe('الإسكندرية');
    expect(s!.km).toBeLessThan(TRAVEL_KM);
    expect(s!.fromCurrentKm).toBeGreaterThan(170);
  });

  it('never suggests the city he already has', () => {
    const s = travelSuggestion(cairo, { lat: 24.1, lng: 32.9 }, cities);
    expect(s?.city.name).toBe('أسوان');
  });

  it('returns null for an empty list instead of throwing', () => {
    expect(nearestCity([], { lat: 0, lng: 0 })).toBeNull();
    expect(travelSuggestion(cairo, { lat: 0, lng: 0 }, [])).toBeNull();
  });
});
