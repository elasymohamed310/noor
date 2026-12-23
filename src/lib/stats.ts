/**
 * The stats panel's arithmetic, kept pure so it can be tested without a store,
 * a DOM or a network.
 *
 * Everything here is derived from data the app already stores: the khatma log,
 * today's dhikr counters, the tasbih counter and the prayer tracker. Nothing is
 * stored twice.
 */
import { addDaysToKey, daysBetweenKeys } from './dayKey';
import { TRACKED_PRAYERS, dayCounts, type PrayerLog } from './prayerLog';

export interface DayScore {
  day: string;
  prayed: number;
  missed: number;
  /** all five prayers marked as prayed */
  complete: boolean;
}

export function dayScore(log: PrayerLog, day: string): DayScore {
  const { prayed, missed } = dayCounts(log, day);
  return { day, prayed, missed, complete: prayed === TRACKED_PRAYERS.length };
}

/** The last `days` days ending today, oldest first. */
export function recentDays(log: PrayerLog, today: string, days = 7): DayScore[] {
  return Array.from({ length: days }, (_, i) => dayScore(log, addDaysToKey(today, i - (days - 1))));
}

/**
 * Consecutive complete days ending today. Today only breaks the streak once it
 * is over: while today is still unmarked or half-marked, the count runs from
 * yesterday, so the number does not drop to zero every morning.
 */
export function prayerStreak(log: PrayerLog, today: string): number {
  let streak = 0;
  let day = today;
  if (!dayScore(log, today).complete) day = addDaysToKey(today, -1);
  // a log cannot be longer than the days it holds; this guard keeps it finite
  for (let guard = 0; guard < 3660; guard++) {
    if (!dayScore(log, day).complete) break;
    streak++;
    day = addDaysToKey(day, -1);
  }
  return streak;
}

export interface PrayerTotals {
  /** prayers marked prayed in the window */
  prayed: number;
  /** prayers marked missed in the window */
  missed: number;
  /** days in the window with all five prayers prayed */
  completeDays: number;
  days: number;
}

export function prayerTotals(log: PrayerLog, today: string, days = 7): PrayerTotals {
  const scores = recentDays(log, today, days);
  return scores.reduce<PrayerTotals>(
    (acc, s) => ({
      prayed: acc.prayed + s.prayed,
      missed: acc.missed + s.missed,
      completeDays: acc.completeDays + (s.complete ? 1 : 0),
      days: acc.days,
    }),
    { prayed: 0, missed: 0, completeDays: 0, days },
  );
}

export interface AdhkarProgress {
  /** dhikr items counted at least once today */
  touched: number;
  /** all items in the adhkar data */
  total: number;
  /** 0-100, rounded down */
  percent: number;
}

export function adhkarProgress(
  progress: Record<string, number>,
  total: number,
): AdhkarProgress {
  const touched = Object.values(progress).filter((count) => count > 0).length;
  const safeTotal = Math.max(0, total);
  return {
    touched,
    total: safeTotal,
    percent: safeTotal === 0 ? 0 : Math.min(100, Math.floor((touched / safeTotal) * 100)),
  };
}

export interface KhatmaStats {
  pagesRead: number;
  /** days with at least one page, counting back from today */
  streak: number;
  /** pages the plan asks for per day */
  perDay: number;
  /** 0-100 of the 604-page mushaf */
  percent: number;
  completed: number;
}

export const MUSHAF_PAGES = 604;

export function khatmaStats(
  khatma: { read: number[]; log: Record<string, number>; targetDays: number; completed: number } | null,
  today: string,
): KhatmaStats {
  if (!khatma) return { pagesRead: 0, streak: 0, perDay: 0, percent: 0, completed: 0 };
  let streak = 0;
  let day = today;
  if (!(khatma.log[today] > 0)) day = addDaysToKey(today, -1);
  for (let guard = 0; guard < 3660; guard++) {
    if (!(khatma.log[day] > 0)) break;
    streak++;
    day = addDaysToKey(day, -1);
  }
  const perDay = khatma.targetDays > 0 ? Math.ceil(MUSHAF_PAGES / khatma.targetDays) : 0;
  return {
    pagesRead: khatma.read.length,
    streak,
    perDay,
    percent: Math.min(100, Math.floor((khatma.read.length / MUSHAF_PAGES) * 100)),
    completed: khatma.completed,
  };
}

/** Today's tasbih count, and the running total the store keeps. */
export function tasbihStats(
  tasbih: { count: number; total: number; day: string; target: number },
  today: string,
): { today: number; total: number; target: number } {
  return {
    today: tasbih.day === today ? tasbih.count : 0,
    total: tasbih.total,
    target: tasbih.target,
  };
}

/** Days between the first tracked day and today, used for the panel's subtitle. */
export function trackingSpan(log: PrayerLog, today: string): number {
  const days = Object.keys(log);
  if (!days.length) return 0;
  const first = days.sort()[0];
  const span = daysBetweenKeys(first, today);
  return Number.isFinite(span) ? span + 1 : 0;
}
