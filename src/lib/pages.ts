import { loadQuran } from '../features/quran/useQuran';

export const TOTAL_PAGES = 604;

interface PageMeta {
  page: number[][];
  juz: number[][];
}

export interface PageAyah {
  surah: number;
  ayah: number;
}

export interface PageSection {
  surah: number;
  startsSurah: boolean;
  ayahs: number[];
}

let metaCache: Promise<PageMeta> | null = null;

export function loadPageMeta(): Promise<PageMeta> {
  metaCache ??= fetch(`${import.meta.env.BASE_URL}data/pages.json`).then((res) => {
    if (!res.ok) throw new Error('failed to load page data');
    return res.json() as Promise<PageMeta>;
  });
  return metaCache;
}

/** Group the ayahs that fall on a mushaf page into per-surah sections. */
export function sectionsForPage(meta: PageMeta, page: number): PageSection[] {
  const sections: PageSection[] = [];
  for (let s = 0; s < meta.page.length; s++) {
    const pages = meta.page[s];
    if (pages[0] > page || pages[pages.length - 1] < page) continue;
    const ayahs: number[] = [];
    for (let i = 0; i < pages.length; i++) if (pages[i] === page) ayahs.push(i + 1);
    if (ayahs.length) sections.push({ surah: s + 1, startsSurah: ayahs[0] === 1, ayahs });
  }
  return sections;
}

export function pageOfAyah(meta: PageMeta, surah: number, ayah: number): number {
  return meta.page[surah - 1]?.[ayah - 1] ?? 1;
}

export function juzOfPage(meta: PageMeta, page: number): number {
  for (let s = 0; s < meta.page.length; s++) {
    const i = meta.page[s].indexOf(page);
    if (i >= 0) return meta.juz[s][i];
  }
  return 1;
}

export { loadQuran };
