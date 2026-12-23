import { toArabicDigits } from './format';
import { DATA_CACHE } from './cacheNames';

const BASE = import.meta.env.BASE_URL;

/** Every tafsir file the app ships: one file per edition per surah. */
export function tafsirUrls(editions: readonly string[], surahCount = 114): string[] {
  const out: string[] = [];
  for (const edition of editions) {
    for (let s = 1; s <= surahCount; s++) {
      out.push(`${BASE}data/tafsir/${edition}/surah-${String(s).padStart(3, '0')}.json`);
    }
  }
  return out;
}

/** The 604-page layout. The first visit deliberately does not download it (1.6 MB). */
export function mushafUrls(): string[] {
  return [`${BASE}data/mushaf.json`];
}

async function openDataCache(): Promise<Cache | null> {
  if (typeof caches === 'undefined') return null;
  try {
    return await caches.open(DATA_CACHE);
  } catch {
    return null;
  }
}

/** How many of these files the cache really holds right now. */
export async function countCached(urls: string[]): Promise<number> {
  const cache = await openDataCache();
  if (!cache) return 0;
  let n = 0;
  for (const url of urls) if (await cache.match(url)) n += 1;
  return n;
}

export interface CacheRun {
  saved: number;
  total: number;
  ok: boolean;
}

/**
 * Fetches and stores each file, then counts what the cache holds rather than what the
 * network answered, so a failed write is never reported as downloaded.
 */
export async function cacheFiles(
  urls: string[],
  onProgress?: (saved: number, total: number) => void,
): Promise<CacheRun> {
  const cache = await openDataCache();
  if (!cache) return { saved: 0, total: urls.length, ok: false };
  let saved = 0;
  for (const url of urls) {
    if (!(await cache.match(url))) {
      try {
        const res = await fetch(url);
        if (res.ok) await cache.put(url, res.clone());
      } catch {
        return { saved, total: urls.length, ok: false };
      }
    }
    if (await cache.match(url)) saved += 1;
    onProgress?.(saved, urls.length);
  }
  return { saved, total: urls.length, ok: saved === urls.length };
}

export async function clearFiles(urls: string[]): Promise<void> {
  const cache = await openDataCache();
  if (!cache) return;
  await Promise.all(urls.map((url) => cache.delete(url)));
}

/** Zero reads as words: a bare Arabic-Indic ٠ draws as a dot and looks like a bullet. */
export function offlineLabel(saved: number, total: number): string {
  if (total <= 0) return 'مفيش ملفات';
  if (saved <= 0) return 'مش محمّل أوفلاين';
  if (saved >= total) return 'محفوظ أوفلاين كله';
  return `محفوظ ${toArabicDigits(saved)} من ${toArabicDigits(total)}`;
}
