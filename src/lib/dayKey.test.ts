import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { addDaysToKey, dateKey, daysBetweenKeys } from './dayKey';

const ORIGINAL_TZ = process.env.TZ;
const useTz = (tz: string) => {
  process.env.TZ = tz;
};
afterEach(() => {
  if (ORIGINAL_TZ === undefined) delete process.env.TZ;
  else process.env.TZ = ORIGINAL_TZ;
});
beforeAll(() => useTz('Africa/Cairo'));

// Cairo is UTC+2 on 2026-11-28 (winter time).
describe('dateKey in Africa/Cairo', () => {
  it('is the local day at 23:30', () => {
    useTz('Africa/Cairo');
    expect(dateKey(new Date('2026-11-28T21:30:00Z'))).toBe('2026-11-28');
  });
  it('rolls to the next day at 00:30 local (UTC date is still the old day)', () => {
    useTz('Africa/Cairo');
    const at = new Date('2026-11-28T22:30:00Z'); // 00:30 Cairo, Nov 29
    expect(at.toISOString().slice(0, 10)).toBe('2026-11-28'); // the old (buggy) key
    expect(dateKey(at)).toBe('2026-11-29');
  });
  it('is the new day at 01:30 local', () => {
    useTz('Africa/Cairo');
    expect(dateKey(new Date('2026-11-28T23:30:00Z'))).toBe('2026-11-29');
  });
  it('rolls over exactly at local midnight', () => {
    useTz('Africa/Cairo');
    expect(dateKey(new Date('2026-11-28T21:59:59Z'))).toBe('2026-11-28');
    expect(dateKey(new Date('2026-11-28T22:00:00Z'))).toBe('2026-11-29');
  });
  it('handles month and year boundaries', () => {
    useTz('Africa/Cairo');
    expect(dateKey(new Date(2026, 10, 30, 23, 59))).toBe('2026-11-30');
    expect(dateKey(new Date(2026, 11, 1, 0, 0))).toBe('2026-12-01');
    expect(dateKey(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
    expect(dateKey(new Date(2027, 0, 1, 0, 30))).toBe('2027-01-01');
    expect(dateKey(new Date('2026-12-31T22:30:00Z'))).toBe('2027-01-01'); // 00:30 Cairo
  });
  it('handles leap years', () => {
    useTz('Africa/Cairo');
    expect(dateKey(new Date(2028, 1, 29, 12, 0))).toBe('2028-02-29');
    expect(dateKey(new Date(2028, 2, 1, 0, 30))).toBe('2028-03-01');
    expect(dateKey(new Date(2027, 1, 28, 23, 59))).toBe('2027-02-28');
    expect(dateKey(new Date(2027, 2, 1, 0, 0))).toBe('2027-03-01');
  });
  it('pads single-digit months and days', () => {
    useTz('Africa/Cairo');
    expect(dateKey(new Date(2026, 0, 5, 10, 0))).toBe('2026-01-05');
  });
});

describe('dateKey across daylight-saving changes', () => {
  // Walk every 30 minutes through the transition days and check the key never
  // goes backwards or skips a day, whatever the zone's rules are.
  const walk = (tz: string, fromUtc: string, days: number) => {
    useTz(tz);
    let t = Date.parse(fromUtc);
    const keys: string[] = [];
    for (let i = 0; i < days * 48; i++, t += 30 * 60000) keys.push(dateKey(new Date(t)));
    const distinct = [...new Set(keys)];
    for (let i = 1; i < distinct.length; i++) {
      expect(distinct[i] > distinct[i - 1]).toBe(true);
      expect(daysBetweenKeys(distinct[i - 1], distinct[i])).toBe(1);
    }
    return distinct;
  };
  it('Cairo spring forward (Egypt uses DST) never skips or repeats a day', () => {
    const d = walk('Africa/Cairo', '2026-04-22T00:00:00Z', 5);
    expect(d.length).toBeGreaterThanOrEqual(5);
  });
  it('Cairo autumn back never skips or repeats a day', () => {
    const d = walk('Africa/Cairo', '2026-10-28T00:00:00Z', 5);
    expect(d.length).toBeGreaterThanOrEqual(5);
  });
  it('another zone (America/New_York, spring and autumn)', () => {
    walk('America/New_York', '2026-03-07T00:00:00Z', 4);
    walk('America/New_York', '2026-10-31T00:00:00Z', 4);
  });
  it('local day differs from the UTC day for a western zone late evening', () => {
    useTz('America/Los_Angeles');
    expect(dateKey(new Date('2026-11-29T03:00:00Z'))).toBe('2026-11-28');
  });
});

describe('key arithmetic is calendar based', () => {
  it('daysBetweenKeys ignores DST and timezone', () => {
    useTz('Africa/Cairo');
    expect(daysBetweenKeys('2026-04-23', '2026-04-25')).toBe(2);
    expect(daysBetweenKeys('2026-10-28', '2026-10-30')).toBe(2);
    useTz('America/New_York');
    expect(daysBetweenKeys('2026-03-07', '2026-03-09')).toBe(2);
  });
  it('daysBetweenKeys across months, years, leap day', () => {
    expect(daysBetweenKeys('2026-11-01', '2026-11-28')).toBe(27);
    expect(daysBetweenKeys('2026-12-31', '2027-01-01')).toBe(1);
    expect(daysBetweenKeys('2028-02-28', '2028-03-01')).toBe(2);
    expect(daysBetweenKeys('2027-02-28', '2027-03-01')).toBe(1);
  });
  it('addDaysToKey crosses boundaries', () => {
    expect(addDaysToKey('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysToKey('2027-01-01', -1)).toBe('2026-12-31');
    expect(addDaysToKey('2028-03-01', -1)).toBe('2028-02-29');
    expect(addDaysToKey('2026-11-30', 1)).toBe('2026-12-01');
  });
});
