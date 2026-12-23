import { describe, expect, it } from 'vitest';
import { ayahFromHash, ayahHref } from './links';

describe('ayah links', () => {
  it('points at the surah with the ayah in the hash', () => {
    expect(ayahHref(1, 1)).toBe('/quran/1#a1');
    expect(ayahHref(2, 255)).toBe('/quran/2#a255');
    expect(ayahHref(114, 6)).toBe('/quran/114#a6');
  });

  it('round-trips through the hash SurahPage reads', () => {
    const cases: [number, number][] = [
      [1, 1],
      [2, 255],
      [18, 10],
      [55, 17],
      [114, 6],
    ];
    for (const [surah, ayah] of cases) {
      const hash = ayahHref(surah, ayah).split('#')[1];
      expect(ayahFromHash(`#${hash}`)).toBe(ayah);
    }
  });

  it('ignores hashes that are not an ayah', () => {
    expect(ayahFromHash('')).toBeNull();
    expect(ayahFromHash('#')).toBeNull();
    expect(ayahFromHash('#a')).toBeNull();
    expect(ayahFromHash('#a0')).toBeNull();
    expect(ayahFromHash('#x12')).toBeNull();
    expect(ayahFromHash('#a12b')).toBeNull();
  });
});
