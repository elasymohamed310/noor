import { describe, expect, it } from 'vitest';
import {
  DEFAULT_RAMADAN,
  isRamadan,
  nextRamadanEvent,
  normaliseRamadan,
  ramadanDay,
  ramadanTimes,
} from './ramadan';
import type { City } from '../types';

const cairo: City = { name: 'القاهرة', lat: 30.0444, lng: 31.2357 };
const opts = { method: 'egyptian', madhab: 'shafi' as const };

describe('Ramadan mode', () => {
  it('is on inside Ramadan and off outside it, in the same year', () => {
    // Umm al-Qura: Ramadan 1448 begins around 2027-02-08 and ends around 2027-03-09
    expect(isRamadan(new Date(2027, 1, 20), 0)).toBe(true);
    expect(ramadanDay(new Date(2027, 1, 20), 0)).toBeGreaterThan(0);
    expect(isRamadan(new Date(2027, 0, 20), 0)).toBe(false);
    expect(isRamadan(new Date(2027, 3, 20), 0)).toBe(false);
    expect(ramadanDay(new Date(2027, 3, 20), 0)).toBe(0);
  });

  it('follows the user\'s own hijri offset across the month boundary', () => {
    // the last day of Sha'ban and the first of Ramadan are one day apart
    const firstDay = new Date(2027, 1, 8);
    const before = new Date(firstDay.getTime() - 86400000);
    const anyRamadan = isRamadan(firstDay, 0) || isRamadan(new Date(firstDay.getTime() + 86400000), 0);
    expect(anyRamadan).toBe(true);
    // with a +1 offset the mode starts a day earlier than without it
    expect(isRamadan(before, 1)).toBe(isRamadan(firstDay, 0));
  });

  it('puts imsak before Fajr by the chosen minutes and iftar at Maghrib', () => {
    const times = ramadanTimes(new Date(2027, 1, 20, 12), cairo, opts, 10);
    expect(times.fajr.getTime() - times.imsak.getTime()).toBe(10 * 60000);
    expect(times.iftar.getTime()).toBeGreaterThan(times.fajr.getTime());
  });

  it('counts down to imsak before dawn and to iftar after it', () => {
    const times = ramadanTimes(new Date(2027, 1, 20, 12), cairo, opts, 10);
    expect(nextRamadanEvent(new Date(times.imsak.getTime() - 3600000), times).kind).toBe('imsak');
    expect(nextRamadanEvent(new Date(times.imsak.getTime() + 3600000), times).kind).toBe('iftar');
    expect(nextRamadanEvent(new Date(times.iftar.getTime() + 3600000), times).kind).toBe('iftar');
  });

  it('normalises the stored setting and keeps it off by default', () => {
    expect(DEFAULT_RAMADAN.imsak).toBe(false);
    expect(normaliseRamadan(undefined)).toEqual(DEFAULT_RAMADAN);
    expect(normaliseRamadan({ imsak: true, minutesBefore: 5 })).toEqual({ imsak: true, minutesBefore: 5 });
    expect(normaliseRamadan({ imsak: true, minutesBefore: 999 }).minutesBefore).toBe(60);
    expect(normaliseRamadan({ imsak: true, minutesBefore: -3 }).minutesBefore).toBe(1);
  });
});
