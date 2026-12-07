/**
 * Where an ayah opens: the surah screen, scrolled to that ayah.
 * SurahPage reads the `#a<ayah>` hash and scrolls the ayah into view.
 */
export function ayahHref(surah: number, ayah: number): string {
  return `/quran/${surah}#a${ayah}`;
}

/** The ayah number in a location hash such as `#a255`, or null. */
export function ayahFromHash(hash: string): number | null {
  const match = /^#a(\d+)$/.exec(hash);
  if (!match) return null;
  const ayah = Number(match[1]);
  return Number.isInteger(ayah) && ayah > 0 ? ayah : null;
}
