import { useEffect, useState } from 'react';
import type { TafsirEntryMap } from '../../types';

export type TafsirEdition = 'muntakhab' | 'muyassar' | 'wasit';

export const TAFSIR_EDITIONS: { id: TafsirEdition; label: string; short: string }[] = [
  { id: 'muntakhab', label: 'المنتخب', short: 'مختصر أزهري' },
  { id: 'muyassar', label: 'الميسر', short: 'مختصر' },
  { id: 'wasit', label: 'الوسيط', short: 'مفصل' },
];

const cache = new Map<string, Promise<TafsirEntryMap>>();

function loadEdition(edition: TafsirEdition, surah: number): Promise<TafsirEntryMap> {
  const key = `${edition}-${surah}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const file = `${import.meta.env.BASE_URL}data/tafsir/${edition}/surah-${String(surah).padStart(3, '0')}.json`;
  const promise = fetch(file).then((res) => {
    if (!res.ok) throw new Error('tafsir load failed');
    return res.json() as Promise<TafsirEntryMap>;
  });
  cache.set(key, promise);
  return promise;
}

export function useTafsir(edition: TafsirEdition, surah: number) {
  const [data, setData] = useState<TafsirEntryMap | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    setData(null);
    setError(false);
    loadEdition(edition, surah)
      .then((map) => alive && setData(map))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [edition, surah]);

  return { data, error, loading: !data && !error };
}

/**
 * Ayahs where the edition has no entry and the nearest earlier entry does NOT
 * cover them (checked in docs/PHASE_6_CONTENT_VERIFICATION.md): showing the earlier
 * ayah's text would be the explanation of a different ayah.
 */
export const KNOWN_MISSING: Record<TafsirEdition, string[]> = {
  muntakhab: ['17:95'],
  muyassar: [],
  wasit: [],
};

export function isKnownMissing(edition: TafsirEdition, surah: number, ayah: number): boolean {
  return KNOWN_MISSING[edition].includes(`${surah}:${ayah}`);
}

/** The entry for an ayah, or the nearest earlier entry that the source covers.
 *  `throughAyah` is the last ayah that entry covers, so the sheet can name the
 *  range instead of passing a neighbour's tafsir off as this ayah's. */
export function entryFor(map: TafsirEntryMap | null, ayah: number, known?: { missing: boolean }) {
  if (!map || known?.missing) return null;
  if (map[ayah]) return { text: map[ayah], exact: true, sourceAyah: ayah, throughAyah: undefined as number | undefined };
  const keys = Object.keys(map)
    .map(Number)
    .sort((a, b) => a - b);
  const earlier = keys.filter((k) => k < ayah).pop();
  if (earlier === undefined) return null;
  const next = keys.find((k) => k > earlier);
  return {
    text: map[earlier],
    exact: false,
    sourceAyah: earlier,
    throughAyah: next === undefined ? undefined : next - 1,
  };
}
