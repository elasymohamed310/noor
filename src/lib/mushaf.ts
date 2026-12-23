import { useEffect, useState } from 'react';

/** One run of words on a printed line: [surah, ayah, text, ends-ayah]. */
export type MushafPart = [surah: number, ayah: number, text: string, ends: number];

/** A printed line: surah band, basmala, a text line, or an empty slot. */
export type MushafLine = [] | ['h', number] | ['b'] | ['t', ...MushafPart[]];

export interface MushafPageData {
  p: number;
  juz: number;
  hizb: number;
  sajdah: boolean;
  lines: MushafLine[];
}

export interface MushafData {
  source: string;
  pages: MushafPageData[];
}

let cache: Promise<MushafData> | null = null;

export function loadMushaf(): Promise<MushafData> {
  cache ??= fetch(`${import.meta.env.BASE_URL}data/mushaf.json`).then((res) => {
    if (!res.ok) throw new Error('failed to load mushaf layout');
    return res.json() as Promise<MushafData>;
  });
  return cache;
}

export function useMushaf() {
  const [data, setData] = useState<MushafData | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    loadMushaf()
      .then((d) => alive && setData(d))
      .catch(() => alive && setError('مش قادر أحمّل صفحات المصحف. جرّب تعيد تحميل الصفحة.'));
    return () => {
      alive = false;
    };
  }, []);
  return { data, error, loading: !data && !error };
}

export function pageData(data: MushafData, page: number): MushafPageData | undefined {
  return data.pages[page - 1];
}

const ayahIndex = new WeakMap<MushafData, Map<string, number>>();

/** Page of every ayah, from the printed layout itself. */
export function ayahPageIndex(data: MushafData): Map<string, number> {
  let index = ayahIndex.get(data);
  if (index) return index;
  index = new Map();
  for (const page of data.pages) {
    for (const line of page.lines) {
      if (!line.length || line[0] !== 't') continue;
      for (let i = 1; i < line.length; i++) {
        const part = line[i] as MushafPart;
        const key = `${part[0]}:${part[1]}`;
        if (!index.has(key)) index.set(key, page.p);
      }
    }
  }
  ayahIndex.set(data, index);
  return index;
}

export function pageOfAyah(data: MushafData, surah: number, ayah: number): number {
  return ayahPageIndex(data).get(`${surah}:${ayah}`) ?? 1;
}

/** First page of every surah (where its band is drawn). */
export function surahStartPages(data: MushafData): Map<number, number> {
  const starts = new Map<number, number>();
  for (const page of data.pages) {
    for (const line of page.lines) {
      if (line.length === 2 && line[0] === 'h') {
        const s = line[1] as number;
        if (!starts.has(s)) starts.set(s, page.p);
      }
    }
  }
  return starts;
}

/** Surahs whose band appears on this page (a page can open two short surahs). */
export function surahsOnPage(data: MushafData, page: number): number[] {
  const p = pageData(data, page);
  if (!p) return [];
  const list: number[] = [];
  for (const line of p.lines) {
    if (line.length === 2 && line[0] === 'h') list.push(line[1] as number);
  }
  return list;
}

/** Surahs whose text is on this page. A surah band printed on the page's last line belongs
 * to the surah that starts on the next page, so it is not counted here. */
export function surahsWithTextOnPage(data: MushafData, page: number): number[] {
  const out: number[] = [];
  for (const { surah } of ayahsOnPage(data, page)) if (!out.includes(surah)) out.push(surah);
  return out;
}

/** Every ayah on a page, in order. */
export function ayahsOnPage(data: MushafData, page: number): { surah: number; ayah: number }[] {
  const p = pageData(data, page);
  if (!p) return [];
  const seen = new Set<string>();
  const out: { surah: number; ayah: number }[] = [];
  for (const line of p.lines) {
    if (!line.length || line[0] !== 't') continue;
    for (let i = 1; i < line.length; i++) {
      const [s, a] = line[i] as MushafPart;
      const key = `${s}:${a}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ surah: s, ayah: a });
    }
  }
  return out;
}
