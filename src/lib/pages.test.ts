import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { juzOfPage, pageOfAyah, sectionsForPage } from './pages';

const meta = JSON.parse(readFileSync('public/data/pages.json', 'utf8'));

describe('mushaf pages', () => {
  it('maps known ayahs to the Madani 604-page layout', () => {
    expect(pageOfAyah(meta, 1, 1)).toBe(1);
    expect(pageOfAyah(meta, 2, 1)).toBe(2);
    expect(pageOfAyah(meta, 114, 6)).toBe(604);
    expect(pageOfAyah(meta, 2, 286)).toBe(49);
  });
  it('covers every ayah exactly once across 604 pages', () => {
    let total = 0;
    for (let p = 1; p <= 604; p++) {
      const secs = sectionsForPage(meta, p);
      expect(secs.length).toBeGreaterThan(0);
      for (const s of secs) total += s.ayahs.length;
    }
    expect(total).toBe(6236);
  });
  it('juz', () => {
    expect(juzOfPage(meta, 1)).toBe(1);
    expect(juzOfPage(meta, 604)).toBe(30);
  });
});
