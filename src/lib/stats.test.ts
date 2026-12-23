import { describe, expect, it } from 'vitest';
import { adhkarProgress, khatmaStats, prayerStreak, prayerTotals, recentDays, tasbihStats, trackingSpan } from './stats';
import { TRACKED_PRAYERS, type PrayerLog } from './prayerLog';

const today = '2026-12-23';

const fullDay = (log: PrayerLog, day: string, mark: 'prayed' | 'missed' = 'prayed'): PrayerLog => {
  const out: PrayerLog = { ...log };
  out[day] = Object.fromEntries(TRACKED_PRAYERS.map((p) => [p, mark])) as PrayerLog[string];
  return out;
};

describe('prayer stats', () => {
  it('counts consecutive complete days back from today', () => {
    let log: PrayerLog = {};
    for (const day of ['2026-12-23', '2026-12-22', '2026-12-21']) log = fullDay(log, day);
    expect(prayerStreak(log, today)).toBe(3);
  });

  it('does not drop the streak to zero just because today is not finished', () => {
    let log: PrayerLog = {};
    for (const day of ['2026-12-22', '2026-12-21']) log = fullDay(log, day);
    expect(prayerStreak(log, today)).toBe(2);
  });

  it('stops at the first day that is not complete', () => {
    let log: PrayerLog = {};
    log = fullDay(log, '2026-12-22');
    log = fullDay(log, '2026-12-21');
    log = { ...log, '2026-12-20': { fajr: 'prayed' } };
    expect(prayerStreak(log, today)).toBe(2);
  });

  it('counts nothing for an empty log', () => {
    expect(prayerStreak({}, today)).toBe(0);
    expect(prayerTotals({}, today)).toEqual({ prayed: 0, missed: 0, completeDays: 0, days: 7 });
  });

  it('summarises the last seven days, oldest first', () => {
    const log = fullDay(fullDay({}, '2026-12-23'), '2026-12-17');
    const days = recentDays(log, today, 7);
    expect(days).toHaveLength(7);
    expect(days[0].day).toBe('2026-12-17');
    expect(days[6].day).toBe(today);
    expect(days[6].complete).toBe(true);
    const totals = prayerTotals(log, today, 7);
    expect(totals.prayed).toBe(10);
    expect(totals.completeDays).toBe(2);
  });

  it('spans from the first tracked day to today', () => {
    expect(trackingSpan({}, today)).toBe(0);
    expect(trackingSpan({ '2026-12-21': { fajr: 'prayed' } }, today)).toBe(3);
  });
});

describe('adhkar, khatma and tasbih stats', () => {
  it('reports the share of adhkar touched today', () => {
    expect(adhkarProgress({ a: 1, b: 0, c: 3 }, 100)).toEqual({ touched: 2, total: 100, percent: 2 });
    expect(adhkarProgress({}, 0)).toEqual({ touched: 0, total: 0, percent: 0 });
    expect(adhkarProgress({ a: 1 }, 2).percent).toBe(50);
  });

  it('reads the khatma without changing it', () => {
    const khatma = { read: Array.from({ length: 151 }, (_, i) => i + 1), log: { '2026-12-23': 4, '2026-12-22': 5 }, targetDays: 30, completed: 1 };
    const s = khatmaStats(khatma, today);
    expect(s.pagesRead).toBe(151);
    expect(s.streak).toBe(2);
    expect(s.perDay).toBe(Math.ceil(604 / 30));
    expect(s.percent).toBe(25);
    expect(khatma.read).toHaveLength(151);
    expect(khatmaStats(null, today)).toEqual({ pagesRead: 0, streak: 0, perDay: 0, percent: 0, completed: 0 });
  });

  it('counts today\'s tasbih only when the stored day is today', () => {
    expect(tasbihStats({ count: 33, total: 900, day: today, target: 100 }, today)).toEqual({ today: 33, total: 900, target: 100 });
    expect(tasbihStats({ count: 33, total: 900, day: '2026-12-22', target: 100 }, today).today).toBe(0);
  });
});
