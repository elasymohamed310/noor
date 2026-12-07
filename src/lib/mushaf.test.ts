import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  ayahsOnPage,
  ayahPageIndex,
  pageOfAyah,
  surahStartPages,
  surahsOnPage,
  surahsWithTextOnPage,
  type MushafData,
  type MushafPart,
} from './mushaf';

const data: MushafData = JSON.parse(readFileSync('public/data/mushaf.json', 'utf8'));

describe('mushaf layout', () => {
  it('has 604 pages, each a full 15-line page', () => {
    expect(data.pages.length).toBe(604);
    for (const page of data.pages) {
      expect(page.lines.length).toBeGreaterThanOrEqual(15);
      expect(page.lines.length).toBeLessThanOrEqual(16);
    }
  });

  it('starts on Al-Fatiha and ends on An-Nas', () => {
    const first = ayahsOnPage(data, 1);
    expect(first[0]).toEqual({ surah: 1, ayah: 1 });
    const last = ayahsOnPage(data, 604);
    expect(last[last.length - 1]).toEqual({ surah: 114, ayah: 6 });
  });

  it('maps ayahs to their printed page', () => {
    expect(pageOfAyah(data, 1, 1)).toBe(1);
    expect(pageOfAyah(data, 2, 1)).toBe(2);
    expect(pageOfAyah(data, 2, 255)).toBe(42); // Ayat al-Kursi
    expect(pageOfAyah(data, 18, 1)).toBe(293);
    expect(pageOfAyah(data, 114, 6)).toBe(604);
  });

  it('flags exactly the pages that carry a sajdah mark', () => {
    const marked = new Set<number>();
    let markedAyahs = 0;
    for (const page of data.pages) {
      for (const line of page.lines) {
        if (!line.length || line[0] !== 't') continue;
        for (const part of line.slice(1) as MushafPart[]) {
          if (part[2].includes('۩')) {
            markedAyahs += 1;
            marked.add(page.p);
          }
        }
      }
    }
    expect(markedAyahs).toBe(15);
    const flagged = data.pages.filter((p) => p.sajdah).map((p) => p.p);
    expect(flagged.sort((a, b) => a - b)).toEqual([...marked].sort((a, b) => a - b));
  });

  it('names the surahs whose text is on the page, not the band at its foot', () => {
    // Page 341 is al-Hajj 73-78 with al-Mu'minun's band printed on the last line.
    expect(surahsWithTextOnPage(data, 341)).toEqual([22]);
    expect(surahsOnPage(data, 341)).toEqual([23]);
    // A page that really opens a surah reports it.
    expect(surahsWithTextOnPage(data, 1)).toEqual([1]);
    expect(surahsWithTextOnPage(data, 2)).toEqual([2]);
    expect(surahsWithTextOnPage(data, 604)).toEqual([112, 113, 114]);
  });

  it('covers all 6236 ayahs exactly once', () => {
    const index = ayahPageIndex(data);
    expect(index.size).toBe(6236);
  });

  it('draws one surah band per surah and one basmala for 112 surahs', () => {
    const starts = surahStartPages(data);
    expect(starts.size).toBe(114);
    let basmalas = 0;
    for (const page of data.pages) {
      for (const line of page.lines) if (line.length === 1 && line[0] === 'b') basmalas++;
    }
    expect(basmalas).toBe(112);
  });

  it('opens short surahs on the last page', () => {
    expect(surahsOnPage(data, 604)).toEqual([112, 113, 114]);
  });
});
