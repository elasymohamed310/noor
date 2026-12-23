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

  it('carries the same text on the reading screen as on the printed page', () => {
    // The owner unified the reading screen on the printed text on 2026-12-07 («وحدها»);
    // this keeps the two sources from drifting apart again.
    const quran = JSON.parse(readFileSync('public/data/quran.json', 'utf8')) as {
      surahs: { n: number; ayahs: string[] }[];
    };
    const layout = new Map<string, string>();
    for (const page of data.pages) {
      for (const line of page.lines) {
        if (!line.length || line[0] !== 't') continue;
        for (const part of line.slice(1) as MushafPart[]) {
          const key = `${part[0]}:${part[1]}`;
          layout.set(key, layout.has(key) ? `${layout.get(key)} ${part[2]}` : part[2]);
        }
      }
    }
    const norm = (text: string) =>
      text
        .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u06E5-\u06E8\u0640\u08F0-\u08FF\u0653-\u0655\u200C-\u200F\uFEFF\u0621\u0660-\u0669\u06DD]/g, '')
        .replace(/[أإآٱ]/g, 'ا')
        .replace(/ى/g, 'ي')
        .replace(/ؤ/g, 'و')
        .replace(/ئ/g, 'ي')
        .replace(/ة/g, 'ه')
        .replace(/\s+/g, '');
    const diffs: string[] = [];
    for (const surah of quran.surahs) {
      surah.ayahs.forEach((text, i) => {
        const key = `${surah.n}:${i + 1}`;
        if (norm(layout.get(key) ?? '') !== norm(text)) diffs.push(key);
      });
    }
    expect(diffs).toEqual([]);
  });

  it('spells the three unified ayahs exactly as the page does', () => {
    const quran = JSON.parse(readFileSync('public/data/quran.json', 'utf8')) as {
      surahs: { n: number; ayahs: string[] }[];
    };
    const wordsOf = (surah: number, ayah: number) => {
      const words: string[] = [];
      for (const page of data.pages) {
        for (const line of page.lines) {
          if (!line.length || line[0] !== 't') continue;
          for (const part of line.slice(1) as MushafPart[]) {
            if (part[0] === surah && part[1] === ayah) words.push(part[2]);
          }
        }
      }
      return words.join(' ');
    };
    for (const [s, a] of [
      [11, 13],
      [12, 39],
      [12, 41],
    ]) {
      expect(quran.surahs[s - 1].ayahs[a - 1]).toBe(wordsOf(s, a));
    }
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
