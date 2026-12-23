/**
 * The reminder a few minutes before each prayer.
 *
 * One switch and one offset for all five prayers; a prayer the user turned off
 * in the prayer list gets no reminder either (the planner builds it inside the
 * same loop as the prayer notification). Off by default, so an install that
 * predates this setting keeps exactly the notifications it had.
 *
 * Nothing here touches the network: the time comes from the same adhan
 * calculation as every other screen, and the device holds the alarm.
 */
import { PRAYER_LABELS } from './prayer';
import type { PrayerKey } from '../types';

export interface PrePrayerSetting {
  enabled: boolean;
  /** minutes before the prayer, PRE_PRAYER_MIN..PRE_PRAYER_MAX */
  minutes: number;
}

/** The offsets the settings row offers as one tap; anything else is "مخصص". */
export const PRE_PRAYER_PRESETS = [5, 10, 15];

export const PRE_PRAYER_MIN = 1;
export const PRE_PRAYER_MAX = 60;

/** Ten minutes is the common choice, but the switch stays off until the user asks. */
export const DEFAULT_PRE_PRAYER: PrePrayerSetting = { enabled: false, minutes: 10 };

/** Whole minutes inside the allowed range; anything unreadable falls back to the default. */
export function clampPrePrayerMinutes(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_PRE_PRAYER.minutes;
  return Math.min(PRE_PRAYER_MAX, Math.max(PRE_PRAYER_MIN, Math.round(value)));
}

/** Fill in anything a stored payload predates or holds badly, without dropping the rest. */
export function normalisePrePrayer(stored: unknown): PrePrayerSetting {
  const raw = (typeof stored === 'object' && stored !== null ? stored : {}) as Record<string, unknown>;
  return {
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : DEFAULT_PRE_PRAYER.enabled,
    minutes:
      typeof raw.minutes === 'number' && Number.isFinite(raw.minutes)
        ? clampPrePrayerMinutes(raw.minutes)
        : DEFAULT_PRE_PRAYER.minutes,
  };
}

/** Settings-row line: "قبل كل صلاة ١٠ د", or "قبل الفجر ١٠ د" for one prayer. */
export function prePrayerLabel(
  minutes: number,
  prayer: PrayerKey | 'all' = 'all',
  toArabic: (value: string | number) => string = (value) => String(value),
): string {
  const safe = clampPrePrayerMinutes(minutes);
  const name = prayer === 'all' ? 'كل صلاة' : PRAYER_LABELS[prayer];
  return `قبل ${name} ${toArabic(safe)} د`;
}

/** The notification title for one prayer's reminder. */
export function prePrayerTitle(
  minutes: number,
  prayer: PrayerKey,
  toArabic: (value: string | number) => string = (value) => String(value),
): string {
  return prePrayerLabel(minutes, prayer, toArabic);
}
