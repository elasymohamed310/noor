import { describe, expect, it } from 'vitest';
import { onAyahEndedInRange } from './playback';

describe('looping a range of ayahs', () => {
  it('moves to the next ayah inside the range', () => {
    expect(onAyahEndedInRange(3, { from: 3, to: 6 })).toEqual({ type: 'next', ayah: 4, playsDone: 0 });
  });

  it('starts the range again at its last ayah instead of leaving it', () => {
    expect(onAyahEndedInRange(6, { from: 3, to: 6 })).toEqual({ type: 'next', ayah: 3, playsDone: 0 });
  });

  it('handles a single-ayah loop and a reversed range without hanging', () => {
    expect(onAyahEndedInRange(5, { from: 5, to: 5 })).toEqual({ type: 'next', ayah: 5, playsDone: 0 });
    expect(onAyahEndedInRange(9, { from: 9, to: 2 })).toEqual({ type: 'next', ayah: 9, playsDone: 0 });
  });
});
