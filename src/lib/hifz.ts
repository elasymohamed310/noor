/**
 * وضع الحفظ: a memorisation plan that runs beside the khatma, plus what the
 * mushaf needs to hide text for self-testing.
 *
 * Everything is local: the plan is a few numbers in the store, the schedule is
 * arithmetic on local day keys, and nothing here talks to a server or needs one.
 */
import { addDaysToKey, daysBetweenKeys } from './dayKey';

/** Spaced review: after the first day, come back after these many days, then repeat the last one. */
export const REVIEW_INTERVALS = [1, 3, 7, 14, 30] as const;

export interface HifzPlan {
  surah: number;
  /** first ayah of the range (1-based) */
  from: number;
  /** last ayah of the range (1-based) */
  to: number;
  /** how many new ayahs a day */
  perDay: number;
  /** day the plan was started, "YYYY-MM-DD" */
  startedAt: string;
}

export interface HifzItem {
  /** the day it was first memorised */
  memorisedAt: string;
  /** how many reviews have been done */
  reps: number;
  /** the day it is next due, "YYYY-MM-DD" */
  due: string;
  /** the last day it was reviewed */
  lastReviewed?: string;
}

export interface HifzState {
  plan: HifzPlan | null;
  /** "surah:ayah" -> item */
  progress: Record<string, HifzItem>;
  /** "surah:ayah" -> true (whole ayah hidden) or the hidden word indexes */
  hidden: Record<string, true | number[]>;
  /** the mushaf's hide-for-testing mode */
  hideMode: boolean;
}

export const EMPTY_HIFZ: HifzState = { plan: null, progress: {}, hidden: {}, hideMode: false };

export const ayahKey = (surah: number, ayah: number) => `${surah}:${ayah}`;

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;

/** Accepts anything a stored payload or an old backup holds, and keeps only what is valid. */
export function normaliseHifz(value: unknown): HifzState {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return { ...EMPTY_HIFZ };
  const raw = value as Record<string, unknown>;
  const planRaw = raw.plan as Record<string, unknown> | null | undefined;
  const plan: HifzPlan | null =
    planRaw && typeof planRaw === 'object' && isCount(planRaw.surah) && isCount(planRaw.from) && isCount(planRaw.to)
      ? {
          surah: planRaw.surah,
          from: Math.max(1, planRaw.from),
          to: Math.max(1, planRaw.to),
          perDay: isCount(planRaw.perDay) && planRaw.perDay > 0 ? planRaw.perDay : 3,
          startedAt: typeof planRaw.startedAt === 'string' && DAY_RE.test(planRaw.startedAt) ? planRaw.startedAt : '1970-01-01',
        }
      : null;

  const progress: Record<string, HifzItem> = {};
  if (typeof raw.progress === 'object' && raw.progress !== null) {
    for (const [key, item] of Object.entries(raw.progress as Record<string, unknown>)) {
      if (!/^\d+:\d+$/.test(key) || typeof item !== 'object' || item === null) continue;
      const it = item as Record<string, unknown>;
      if (typeof it.memorisedAt !== 'string' || !DAY_RE.test(it.memorisedAt)) continue;
      progress[key] = {
        memorisedAt: it.memorisedAt,
        reps: isCount(it.reps) ? it.reps : 0,
        due: typeof it.due === 'string' && DAY_RE.test(it.due) ? it.due : it.memorisedAt,
        ...(typeof it.lastReviewed === 'string' && DAY_RE.test(it.lastReviewed) ? { lastReviewed: it.lastReviewed } : {}),
      };
    }
  }

  const hidden: Record<string, true | number[]> = {};
  if (typeof raw.hidden === 'object' && raw.hidden !== null) {
    for (const [key, val] of Object.entries(raw.hidden as Record<string, unknown>)) {
      if (!/^\d+:\d+$/.test(key)) continue;
      if (val === true) hidden[key] = true;
      else if (Array.isArray(val)) {
        const words = val.filter((n): n is number => isCount(n));
        if (words.length) hidden[key] = [...new Set(words)].sort((a, b) => a - b);
      }
    }
  }

  return { plan, progress, hidden, hideMode: raw.hideMode === true };
}

/** The next review day for an item that has been reviewed `reps` times. */
export function nextDue(day: string, reps: number): string {
  const interval = REVIEW_INTERVALS[Math.min(reps, REVIEW_INTERVALS.length - 1)];
  return addDaysToKey(day, interval);
}

/** Marks an ayah memorised today; it comes back tomorrow. */
export function markMemorised(state: HifzState, surah: number, ayah: number, today: string): HifzState {
  const key = ayahKey(surah, ayah);
  return {
    ...state,
    progress: {
      ...state.progress,
      [key]: { memorisedAt: today, reps: 0, due: nextDue(today, 0) },
    },
  };
}

/** Marks a review done today and pushes the next one out along the intervals. */
export function markReviewed(state: HifzState, surah: number, ayah: number, today: string): HifzState {
  const key = ayahKey(surah, ayah);
  const item = state.progress[key];
  if (!item) return markMemorised(state, surah, ayah, today);
  const reps = item.reps + 1;
  return {
    ...state,
    progress: { ...state.progress, [key]: { ...item, reps, due: nextDue(today, reps), lastReviewed: today } },
  };
}

export interface DueItem {
  surah: number;
  ayah: number;
  key: string;
  item: HifzItem;
  /** days past its due date (0 = due today) */
  late: number;
}

/** Everything memorised whose review is due today or earlier, oldest first. */
export function dueReviews(state: HifzState, today: string): DueItem[] {
  return Object.entries(state.progress)
    .filter(([, item]) => item.due <= today)
    .map(([key, item]) => {
      const [surah, ayah] = key.split(':').map(Number);
      return { surah, ayah, key, item, late: Math.max(0, daysBetweenKeys(item.due, today)) };
    })
    .sort((a, b) => (a.item.due < b.item.due ? -1 : a.item.due > b.item.due ? 1 : a.surah - b.surah || a.ayah - b.ayah));
}

/** The new ayahs to memorise today, continuing the plan where the progress stops. */
export function todayNew(state: HifzState, today: string): { surah: number; ayah: number }[] {
  const plan = state.plan;
  if (!plan) return [];
  const out: { surah: number; ayah: number }[] = [];
  for (let ayah = plan.from; ayah <= plan.to && out.length < plan.perDay; ayah++) {
    if (!state.progress[ayahKey(plan.surah, ayah)]) out.push({ surah: plan.surah, ayah });
  }
  if (!out.length) return [];
  // the daily amount is paced from the start day, so a missed day does not pile up silently
  const elapsed = Math.max(0, daysBetweenKeys(plan.startedAt, today));
  const target = Math.min(plan.to - plan.from + 1, plan.perDay * (elapsed + 1));
  const done = Object.keys(state.progress).filter((k) => k.startsWith(`${plan.surah}:`)).length;
  const remainingToday = Math.min(plan.perDay, Math.max(0, target - done));
  return out.slice(0, Math.max(0, remainingToday));
}

export interface HifzSummary {
  memorised: number;
  total: number;
  due: number;
  percent: number;
  /** consecutive days with at least one memorised or reviewed ayah */
  streak: number;
}

export function hifzSummary(state: HifzState, today: string): HifzSummary {
  const total = state.plan ? Math.max(0, state.plan.to - state.plan.from + 1) : 0;
  const memorised = state.plan
    ? Object.keys(state.progress).filter((k) => k.startsWith(`${state.plan!.surah}:`)).length
    : Object.keys(state.progress).length;
  const days = new Set<string>();
  for (const item of Object.values(state.progress)) {
    days.add(item.memorisedAt);
    if (item.lastReviewed) days.add(item.lastReviewed);
  }
  let streak = 0;
  let day = today;
  if (!days.has(day)) day = addDaysToKey(day, -1);
  for (let guard = 0; guard < 3660; guard++) {
    if (!days.has(day)) break;
    streak++;
    day = addDaysToKey(day, -1);
  }
  return {
    memorised,
    total,
    due: dueReviews(state, today).length,
    percent: total === 0 ? 0 : Math.min(100, Math.floor((memorised / total) * 100)),
    streak,
  };
}

/** Tap a word: hide it, or show it again if it is already hidden. */
export function toggleHiddenWord(state: HifzState, surah: number, ayah: number, word: number): HifzState {
  const key = ayahKey(surah, ayah);
  const current = state.hidden[key];
  if (current === true) {
    // the whole ayah was hidden: start a per-word list without this word
    const words = new Set<number>();
    return { ...state, hidden: { ...state.hidden, [key]: [...words] } };
  }
  const words = new Set(current ?? []);
  if (words.has(word)) words.delete(word);
  else words.add(word);
  const next = { ...state.hidden };
  if (words.size) next[key] = [...words].sort((a, b) => a - b);
  else delete next[key];
  return { ...state, hidden: next };
}

/** Tap an ayah's number: hide the whole ayah, or bring it back. */
export function toggleHiddenAyah(state: HifzState, surah: number, ayah: number): HifzState {
  const key = ayahKey(surah, ayah);
  const next = { ...state.hidden };
  if (next[key] === true) delete next[key];
  else next[key] = true;
  return { ...state, hidden: next };
}

export function isWordHidden(state: HifzState, surah: number, ayah: number, word: number): boolean {
  const value = state.hidden[ayahKey(surah, ayah)];
  if (value === true) return true;
  return Array.isArray(value) && value.includes(word);
}

/** "من الآية ٣ إلى ١٢" — how a plan reads in the UI. */
export function planLabel(plan: HifzPlan): string {
  return plan.from === plan.to ? `الآية ${plan.from}` : `الآيات ${plan.from}–${plan.to}`;
}
