export type DownloadMarks = Record<string, number>;

/**
 * Keeps a download mark only while the cache really holds the whole surah.
 *
 * `cached` maps the same key (`reciter:surah`) to how many of its ayahs are in
 * the cache now. A mark whose files are gone or incomplete is dropped, so the
 * app can never say "downloaded" for a surah that will not play offline.
 */
export function reconcileDownloaded(
  marks: DownloadMarks,
  cached: Record<string, number>,
): { marks: DownloadMarks; dropped: string[] } {
  const next: DownloadMarks = {};
  const dropped: string[] = [];
  for (const [key, expected] of Object.entries(marks)) {
    const have = cached[key] ?? 0;
    if (expected > 0 && have >= expected) next[key] = expected;
    else dropped.push(key);
  }
  return { marks: next, dropped };
}
