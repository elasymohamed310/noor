import { describe, expect, it } from 'vitest';
import { daysBetween, streak } from './KhatmaPage';

describe('khatma helpers', () => {
  it('counts consecutive days, today empty does not break', () => {
    const log = { '2026-11-27': 3, '2026-11-26': 1, '2026-11-24': 5 };
    expect(streak(log, '2026-11-28')).toBe(2);
    expect(streak({ ...log, '2026-11-28': 2 }, '2026-11-28')).toBe(3);
    expect(streak({}, '2026-11-28')).toBe(0);
  });
  it('days between', () => {
    expect(daysBetween('2026-11-01', '2026-11-28')).toBe(27);
  });
});
