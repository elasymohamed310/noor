import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { TOTAL_PAGES, juzOfPage, pageOfAyah, sectionsForPage } from './pages';
import { ayahPageIndex } from './mushaf';

const meta = JSON.parse(readFileSync('public/data/pages.json', 'utf8'));
const mushaf = JSON.parse(readFileSync('public/data/mushaf.json', 'utf8'));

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

// One source of truth: mushaf.json holds the printed layout, pages.json is a
// derived mirror (scripts/build-pages.mjs). These tests fail the moment the two
// drift apart, so no screen can be given a page number the mushaf disagrees with.
describe('pages.json mirrors mushaf.json exactly', () => {
  it('agrees on the page of all 6,236 ayahs', () => {
    const index = ayahPageIndex(mushaf);
    let checked = 0;
    for (let s = 0; s < meta.page.length; s++) {
      for (let a = 0; a < meta.page[s].length; a++) {
        const key = `${s + 1}:${a + 1}`;
        const expected = index.get(key);
        expect(expected, `ayah ${key} is missing from mushaf.json`).toBeDefined();
        expect(meta.page[s][a], `ayah ${key}`).toBe(expected);
        checked += 1;
      }
    }
    expect(checked).toBe(6236);
  });

  it('agrees on the juz of every ayah', () => {
    const juzByPage = new Map<number, number>(mushaf.pages.map((p: { p: number; juz: number }) => [p.p, p.juz]));
    for (let s = 0; s < meta.page.length; s++) {
      for (let a = 0; a < meta.page[s].length; a++) {
        expect(meta.juz[s][a], `ayah ${s + 1}:${a + 1}`).toBe(juzByPage.get(meta.page[s][a]));
      }
    }
  });

  it('has the same page count as TOTAL_PAGES', () => {
    expect(mushaf.pages.length).toBe(TOTAL_PAGES);
  });
});
