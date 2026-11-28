import { describe, expect, it } from 'vitest';
import { OCCASIONS } from './occasions';

describe('occasions disputed flags', () => {
  it('flags exactly mawlid, isra, mid-shaban and qadr', () => {
    expect(OCCASIONS.filter((o) => o.disputed).map((o) => o.id).sort()).toEqual(['isra', 'mawlid', 'mid-shaban', 'qadr']);
  });
  it('keeps every occasion listed (nothing removed)', () => {
    expect(OCCASIONS.map((o) => o.id)).toEqual([
      'new-year', 'ashura', 'mawlid', 'isra', 'mid-shaban', 'ramadan', 'qadr', 'fitr', 'arafah', 'adha',
    ]);
  });
});
