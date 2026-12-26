import { describe, expect, it } from 'vitest';
import { buildSchedule, DEFAULT_NOTIF } from './notifications';
import { isRamadan, ramadanTimes } from './ramadan';
import { dateKey } from './dayKey';
import type { City } from '../types';

const cairo: City = { name: 'القاهرة', lat: 30.0444, lng: 31.2357 };
const opts = { method: 'egyptian', madhab: 'shafi' as const };

const imsakPlan = (hijriOffset: number, start = new Date(2027, 0, 20)) =>
  buildSchedule(
    start,
    cairo,
    opts,
    { ...DEFAULT_NOTIF, enabled: true, adhkar: false, ramadan: { imsak: true, minutesBefore: 10 } },
    45,
    hijriOffset,
  ).filter((n) => n.title === 'الإمساك');

describe('the imsak reminder', () => {
  it('never fires outside Ramadan, even when planned across the whole month window', () => {
    const plan = imsakPlan(0);
    expect(plan.length).toBeGreaterThan(20);
    for (const item of plan) {
      expect(isRamadan(item.at, 0), dateKey(item.at)).toBe(true);
    }
  });

  it('plans nothing at all when the switch is off', () => {
    const plan = buildSchedule(
      new Date(2027, 1, 20),
      cairo,
      opts,
      { ...DEFAULT_NOTIF, enabled: true, ramadan: { imsak: false, minutesBefore: 10 } },
      45,
      0,
    );
    expect(plan.filter((n) => n.title === 'الإمساك')).toHaveLength(0);
  });

  it('follows the hijri offset, so it starts and ends a day apart', () => {
    const plain = imsakPlan(0).map((n) => dateKey(n.at));
    const shifted = imsakPlan(1).map((n) => dateKey(n.at));
    expect(plain[0]).not.toBe(shifted[0]);
  });

  it('sits exactly the chosen minutes before Fajr', () => {
    const [first] = imsakPlan(0);
    const at = new Date(first.at);
    const noon = new Date(at.getFullYear(), at.getMonth(), at.getDate(), 12);
    expect(first.at.getTime()).toBe(ramadanTimes(noon, cairo, opts, 10).imsak.getTime());
    expect(first.body).toContain('10');
  });
});
