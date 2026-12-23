import { describe, expect, it } from 'vitest';
import { EMPTY_PRAYER_LOG, dayCounts, markFor, normalisePrayerLog, setMark, TRACKED_PRAYERS } from './prayerLog';

const day = '2026-12-23';

describe('prayer log', () => {
  it('marks a prayer, and clears it when the same mark is tapped again', () => {
    const once = setMark({}, day, 'fajr', 'prayed');
    expect(once).toEqual({ [day]: { fajr: 'prayed' } });
    const twice = setMark(once, day, 'fajr', 'prayed');
    expect(twice).toEqual({});
  });

  it('switches a mark instead of duplicating it', () => {
    const log = setMark(setMark({}, day, 'asr', 'prayed'), day, 'asr', 'missed');
    expect(log[day].asr).toBe('missed');
  });

  it('keeps other days untouched', () => {
    const base = setMark({}, '2026-12-22', 'isha', 'prayed');
    const next = setMark(base, day, 'fajr', 'missed');
    expect(next['2026-12-22']).toEqual({ isha: 'prayed' });
    expect(base[day]).toBeUndefined();
  });

  it('never marks sunrise, and never writes a malformed day', () => {
    expect(setMark({}, day, 'sunrise' as never, 'prayed')).toEqual({});
    expect(setMark({}, '23-12-2026', 'fajr', 'prayed')).toEqual({});
  });

  it('drops junk from a stored payload but keeps valid marks', () => {
    const junk = {
      [day]: { fajr: 'prayed', dhuhr: 'later', sunrise: 'prayed' },
      'not-a-day': { fajr: 'prayed' },
      '2026-12-21': 'prayed',
      '2026-12-20': { maghrib: 'missed' },
    };
    expect(normalisePrayerLog(junk)).toEqual({
      [day]: { fajr: 'prayed' },
      '2026-12-20': { maghrib: 'missed' },
    });
  });

  it('returns an empty log for anything that is not an object', () => {
    expect(normalisePrayerLog(undefined)).toEqual(EMPTY_PRAYER_LOG);
    expect(normalisePrayerLog([])).toEqual({});
    expect(normalisePrayerLog('x')).toEqual({});
  });

  it('reads a mark back and counts the day', () => {
    let log = setMark({}, day, 'fajr', 'prayed');
    log = setMark(log, day, 'dhuhr', 'missed');
    expect(markFor(log, day, 'fajr')).toBe('prayed');
    expect(markFor(log, day, 'sunrise')).toBeUndefined();
    expect(dayCounts(log, day)).toEqual({ prayed: 1, missed: 1, marked: 2 });
    expect(dayCounts(log, '2026-01-01')).toEqual({ prayed: 0, missed: 0, marked: 0 });
    expect(TRACKED_PRAYERS).toHaveLength(5);
  });
});
