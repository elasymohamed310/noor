import { TOTAL_PAGES } from './pages';
import { addDaysToKey, daysBetweenKeys } from './dayKey';

export interface KhatmaPlan {
  startedAt: string;
  targetDays: number;
  read: number[];
  log: Record<string, number>;
  completed: number;
}

export const daysBetween = (from: string, to: string): number => daysBetweenKeys(from, to);

/** Consecutive days with at least one page read; an empty today does not break the run. */
export function streak(log: Record<string, number>, today: string): number {
  let count = 0;
  let key = today;
  if (!(log[today] > 0)) key = addDaysToKey(key, -1);
  while (log[key] > 0) {
    count++;
    key = addDaysToKey(key, -1);
  }
  return count;
}

/** The next `count` pages that are still unread, in mushaf order. */
export function nextUnreadPages(read: number[], count: number): number[] {
  const done = new Set(read);
  const out: number[] = [];
  for (let p = 1; p <= TOTAL_PAGES && out.length < count; p++) {
    if (!done.has(p)) out.push(p);
  }
  return out;
}

export function firstUnreadPage(read: number[]): number {
  const done = new Set(read);
  for (let p = 1; p <= TOTAL_PAGES; p++) if (!done.has(p)) return p;
  return TOTAL_PAGES;
}

export interface Portion {
  /** Pages to read today, in order. */
  pages: number[];
  /** Pages per day this plan asks for, at the current pace. */
  target: number;
  /** Pages already marked today. */
  doneToday: number;
  remaining: number;
  daysLeft: number;
  /** Pages behind the plan (0 when on track or ahead). */
  behind: number;
  complete: boolean;
  /** True when today's portion is already covered. */
  doneTodayEnough: boolean;
}

/**
 * Today's portion for a plan: the unread pages left divided over the days left, capped at what
 * is actually left. Reading ahead shrinks tomorrow's portion instead of being punished.
 */
export function portionFor(plan: KhatmaPlan, today: string): Portion {
  const done = new Set(plan.read);
  const remaining = TOTAL_PAGES - done.size;
  const elapsed = Math.max(0, daysBetween(plan.startedAt, today));
  const daysLeft = Math.max(1, plan.targetDays - elapsed);
  const target = remaining === 0 ? 0 : Math.min(remaining, Math.ceil(remaining / daysLeft));
  const doneToday = plan.log[today] ?? 0;
  const expectedByNow = Math.min(
    TOTAL_PAGES,
    Math.ceil((TOTAL_PAGES * Math.min(elapsed, plan.targetDays)) / plan.targetDays),
  );
  const behind = Math.max(0, expectedByNow - done.size);
  return {
    pages: nextUnreadPages(plan.read, target),
    target,
    doneToday,
    remaining,
    daysLeft,
    behind,
    complete: remaining === 0,
    doneTodayEnough: remaining === 0 || doneToday >= target,
  };
}

/** Calendar day the plan is due to finish, "YYYY-MM-DD". */
export function finishBy(plan: KhatmaPlan): string {
  return addDaysToKey(plan.startedAt, Math.max(0, plan.targetDays - 1));
}
