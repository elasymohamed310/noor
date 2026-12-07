import { USER_AUDIO_CACHE } from './cacheNames';

const CACHE_NAME = USER_AUDIO_CACHE;

export const audioCacheSupported = () => typeof caches !== 'undefined';

async function openCache(): Promise<Cache | null> {
  if (!audioCacheSupported()) return null;
  try {
    return await caches.open(CACHE_NAME);
  } catch {
    return null;
  }
}

/** رابط blob للملف المحمّل، أو null لو مش موجود في الكاش */
export async function getCachedBlobUrl(url: string): Promise<string | null> {
  const cache = await openCache();
  if (!cache) return null;
  const hit = await cache.match(url);
  if (!hit) return null;
  try {
    return URL.createObjectURL(await hit.blob());
  } catch {
    return null;
  }
}

export async function isCached(url: string): Promise<boolean> {
  const cache = await openCache();
  if (!cache) return false;
  return Boolean(await cache.match(url));
}

/** يحمّل ملف آية واحدة للكاش، ويرجّع حجمه بالبايت */
export async function cacheAudio(url: string): Promise<number> {
  const cache = await openCache();
  if (!cache) throw new Error('التخزين مش متاح على المتصفح ده');
  const existing = await cache.match(url);
  if (existing) {
    const size = Number(existing.headers.get('content-length') ?? 0);
    return size;
  }
  const res = await fetch(url, { mode: 'cors' });
  if (!res.ok) throw new Error(`فشل التحميل (${res.status})`);
  const clone = res.clone();
  await cache.put(url, clone);
  const blob = await res.blob();
  return blob.size;
}

export async function cachedCount(urls: string[]): Promise<number> {
  const cache = await openCache();
  if (!cache) return 0;
  let count = 0;
  for (const url of urls) {
    if (await cache.match(url)) count += 1;
  }
  return count;
}

export async function deleteAudio(urls: string[]): Promise<void> {
  const cache = await openCache();
  if (!cache) return;
  await Promise.all(urls.map((url) => cache.delete(url)));
}
