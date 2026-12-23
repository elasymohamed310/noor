/**
 * Ramadan mode: seasonal, and invisible outside Ramadan.
 *
 * The month comes from the same Umm al-Qura conversion the calendar uses, with
 * the user's own day offset, so the mode starts and ends when his Hijri date
 * does. Nothing here needs a network, and nothing fires in any other month.
 */
import { hijriNumbers } from './hijri';
import { daySlots, type PrayerOptions } from './prayer';
import type { City } from '../types';

export const RAMADAN_MONTH = 9;

export interface RamadanSetting {
  /** imsak reminder before Fajr; off by default so nothing buzzes unasked */
  imsak: boolean;
  minutesBefore: number;
}

export const DEFAULT_RAMADAN: RamadanSetting = { imsak: false, minutesBefore: 10 };
export const IMSAK_MIN = 1;
export const IMSAK_MAX = 60;

export function isRamadan(date: Date, hijriOffset = 0): boolean {
  return hijriNumbers(date, hijriOffset).month === RAMADAN_MONTH;
}

/** Which day of Ramadan it is (1..30), or 0 when the date is not in Ramadan. */
export function ramadanDay(date: Date, hijriOffset = 0): number {
  const h = hijriNumbers(date, hijriOffset);
  return h.month === RAMADAN_MONTH ? h.day : 0;
}

export interface RamadanTimes {
  /** when eating stops */
  imsak: Date;
  fajr: Date;
  /** when fasting ends */
  iftar: Date;
}

/** Imsak, Fajr and Maghrib for one day, from the same prayer calculation as everything else. */
export function ramadanTimes(
  date: Date,
  city: City,
  options: PrayerOptions,
  minutesBefore = DEFAULT_RAMADAN.minutesBefore,
): RamadanTimes {
  const slots = daySlots(date, city, { ...options, rounding: 'none' });
  const at = (key: 'fajr' | 'maghrib') => slots.find((s) => s.key === key)!.at;
  const fajr = at('fajr');
  return {
    imsak: new Date(fajr.getTime() - Math.max(0, minutesBefore) * 60000),
    fajr,
    iftar: at('maghrib'),
  };
}

export interface RamadanEvent {
  kind: 'imsak' | 'iftar';
  at: Date;
}

/** The next of the two moments, so the home card can count down to it. */
export function nextRamadanEvent(now: Date, times: RamadanTimes): RamadanEvent {
  if (now.getTime() < times.imsak.getTime()) return { kind: 'imsak', at: times.imsak };
  if (now.getTime() < times.iftar.getTime()) return { kind: 'iftar', at: times.iftar };
  return { kind: 'iftar', at: times.iftar };
}

/** Clamp whatever is stored to something usable. */
export function normaliseRamadan(value: unknown): RamadanSetting {
  if (typeof value !== 'object' || value === null) return { ...DEFAULT_RAMADAN };
  const raw = value as Record<string, unknown>;
  const minutes =
    typeof raw.minutesBefore === 'number' && Number.isFinite(raw.minutesBefore)
      ? Math.min(IMSAK_MAX, Math.max(IMSAK_MIN, Math.round(raw.minutesBefore)))
      : DEFAULT_RAMADAN.minutesBefore;
  return { imsak: raw.imsak === true, minutesBefore: minutes };
}
