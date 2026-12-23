import { describe, expect, it } from 'vitest';
import { entryFor, isKnownMissing } from './useTafsir';

const map = { 94: 'تفسير ٩٤', 96: 'تفسير ٩٦' };

describe('tafsir entryFor', () => {
  it('returns the exact entry', () => {
    expect(entryFor(map, 94)).toEqual({ text: 'تفسير ٩٤', exact: true, sourceAyah: 94 });
  });
  it('falls back to the nearest earlier entry for grouped ayahs and names the range it covers', () => {
    expect(entryFor(map, 95)).toEqual({ text: 'تفسير ٩٤', exact: false, sourceAyah: 94, throughAyah: 95 });
  });
  it('leaves the range open when the entry is the last one in the surah', () => {
    const open = entryFor(map, 99);
    expect(open).toEqual({ text: 'تفسير ٩٦', exact: false, sourceAyah: 96, throughAyah: undefined });
  });
  it('shows nothing for a known missing ayah instead of the previous ayah text', () => {
    expect(isKnownMissing('muntakhab', 17, 95)).toBe(true);
    expect(isKnownMissing('muyassar', 17, 95)).toBe(false);
    expect(entryFor(map, 95, { missing: true })).toBeNull();
  });
});
