import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

interface Section {
  t: string;
  items: { x: string; r: number }[];
}
const data = JSON.parse(readFileSync('public/data/adhkar.json', 'utf8')) as Section[];

/** Letters only: diacritics, punctuation and spacing must not hide a duplicate. */
const norm = (text: string) =>
  text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[^\u0621-\u064A0-9]/g, '');

/**
 * The rule for "a repeated dhikr": inside ONE section, the same wording with the
 * same count twice is a data bug. The same dhikr in two different sections is
 * not: the sunnah says several of them in the morning and again in the evening,
 * and al-Nawawi lists them in both places, so they stay.
 */
describe('adhkar duplicates', () => {
  it('has no dhikr repeated inside a single section with the same count', () => {
    const found: string[] = [];
    data.forEach((section) => {
      const seen = new Map<string, number>();
      section.items.forEach((item, i) => {
        const key = `${norm(item.x)}#${item.r}`;
        const first = seen.get(key);
        if (first !== undefined) found.push(`${section.t}: item ${first} and ${i}`);
        else seen.set(key, i);
      });
    });
    expect(found).toEqual([]);
  });

  it('keeps the same dhikr in two sections when the sunnah says it in both', () => {
    const where = new Map<string, Set<number>>();
    data.forEach((section, s) =>
      section.items.forEach((item) => {
        const key = norm(item.x);
        const set = where.get(key) ?? new Set<number>();
        set.add(s);
        where.set(key, set);
      }),
    );
    // «اللهم عالم الغيب والشهادة...» is said at night in the sleep adhkar as well
    const shared = [...where.values()].filter((sections) => sections.size > 1);
    expect(shared.length).toBeGreaterThan(0);
  });

  it('keeps near-duplicates that differ in count, because the count is the point', () => {
    const morning = data[0].items;
    const same = morning.filter((item) => norm(item.x).startsWith(norm('لا إله إلا الله وحده لا شريك له')));
    const counts = new Set(same.map((item) => item.r));
    // ten times in one place and a hundred in another are two different adhkar
    expect(counts.size).toBeGreaterThan(1);
  });
});
