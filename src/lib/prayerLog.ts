/**
 * The prayer tracker: for each local day, whether each of the five prayers was
 * prayed or missed.
 *
 * Keys are local calendar days ("YYYY-MM-DD", see lib/dayKey.ts), never UTC
 * instants. Everything is stored on the device and nothing is synced.
 */
import type { PrayerKey } from '../types';

export const TRACKED_PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
export type TrackedPrayer = (typeof TRACKED_PRAYERS)[number];
export type PrayerMark = 'prayed' | 'missed';

/** day key -> prayer -> mark. A prayer with no entry has not been marked yet. */
export type PrayerLog = Record<string, Partial<Record<TrackedPrayer, PrayerMark>>>;

export const EMPTY_PRAYER_LOG: PrayerLog = {};

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const isTracked = (key: string): key is TrackedPrayer =>
  (TRACKED_PRAYERS as readonly string[]).includes(key);

/**
 * Accepts anything a stored payload or an old backup may hold and returns a log
 * with only valid days, prayers and marks. Unknown keys are dropped, never
 * invented, so an import can never corrupt another field.
 */
export function normalisePrayerLog(value: unknown): PrayerLog {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
  const out: PrayerLog = {};
  for (const [day, marks] of Object.entries(value as Record<string, unknown>)) {
    if (!DAY_RE.test(day)) continue;
    if (typeof marks !== 'object' || marks === null || Array.isArray(marks)) continue;
    const clean: Partial<Record<TrackedPrayer, PrayerMark>> = {};
    for (const [prayer, mark] of Object.entries(marks as Record<string, unknown>)) {
      if (!isTracked(prayer)) continue;
      if (mark !== 'prayed' && mark !== 'missed') continue;
      clean[prayer] = mark;
    }
    if (Object.keys(clean).length) out[day] = clean;
  }
  return out;
}

/** What a day holds for one prayer, or undefined when it is still unmarked. */
export function markFor(log: PrayerLog, day: string, prayer: PrayerKey): PrayerMark | undefined {
  return isTracked(prayer) ? log[day]?.[prayer] : undefined;
}

/** Marks a prayer, or clears it when the same mark is tapped again. */
export function setMark(log: PrayerLog, day: string, prayer: PrayerKey, mark: PrayerMark): PrayerLog {
  if (!isTracked(prayer) || !DAY_RE.test(day)) return log;
  const dayMarks = { ...(log[day] ?? {}) };
  if (dayMarks[prayer] === mark) delete dayMarks[prayer];
  else dayMarks[prayer] = mark;
  const next: PrayerLog = { ...log };
  if (Object.keys(dayMarks).length) next[day] = dayMarks;
  else delete next[day];
  return next;
}

/** How many of the five prayers that day are marked, and how. */
export function dayCounts(log: PrayerLog, day: string): { prayed: number; missed: number; marked: number } {
  const marks = log[day] ?? {};
  let prayed = 0;
  let missed = 0;
  for (const prayer of TRACKED_PRAYERS) {
    if (marks[prayer] === 'prayed') prayed++;
    else if (marks[prayer] === 'missed') missed++;
  }
  return { prayed, missed, marked: prayed + missed };
}
