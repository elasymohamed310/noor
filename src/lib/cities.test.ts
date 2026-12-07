import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

interface City {
  name: string;
  lat: number;
  lng: number;
}

const cities: City[] = JSON.parse(
  readFileSync(new URL('../../public/data/cities.json', import.meta.url), 'utf8'),
);

const km = (a: City, b: City) => {
  const p = Math.PI / 180;
  return (
    6371 *
    Math.hypot(
      (b.lng - a.lng) * p * Math.cos(((a.lat + b.lat) / 2) * p),
      (b.lat - a.lat) * p,
    )
  );
};

describe('the offline city list', () => {
  it('covers the country well enough that the search is not needed', () => {
    expect(cities.length).toBeGreaterThanOrEqual(90);
  });

  it('keeps every point inside Egypt', () => {
    for (const c of cities) {
      expect(c.name.trim().length).toBeGreaterThan(1);
      expect(c.lat).toBeGreaterThan(22);
      expect(c.lat).toBeLessThan(31.8);
      expect(c.lng).toBeGreaterThan(24.5);
      expect(c.lng).toBeLessThan(36.9);
    }
  });

  it('has no duplicate names', () => {
    const names = cities.map((c) => c.name.trim());
    expect(new Set(names).size).toBe(names.length);
  });

  it('has no two entries on top of each other', () => {
    for (let i = 0; i < cities.length; i += 1) {
      for (let j = i + 1; j < cities.length; j += 1) {
        const d = km(cities[i], cities[j]);
        if (d < 1) throw new Error(`${cities[i].name} and ${cities[j].name} are ${d.toFixed(2)} km apart`);
      }
    }
  });
});
