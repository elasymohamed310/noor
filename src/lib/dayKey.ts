/**
 * Calendar-day keys ("YYYY-MM-DD") for daily counters.
 *
 * `dateKey` reads the LOCAL year/month/day of an instant. A key is a calendar
 * date, not an instant: all arithmetic below works on the Y/M/D numbers only
 * (via UTC midnight of those numbers, which has no DST or offset effects).
 */
const pad = (n: number, width = 2) => String(n).padStart(width, '0');

export function dateKey(date: Date = new Date()): string {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function keyToUtcMs(key: string): number {
  const m = KEY_RE.exec(key);
  if (!m) return Number.NaN;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

/** Whole calendar days from `from` to `to` (both "YYYY-MM-DD"). */
export function daysBetweenKeys(from: string, to: string): number {
  return Math.round((keyToUtcMs(to) - keyToUtcMs(from)) / 86400000);
}

/** The calendar day `delta` days after `key` (negative goes back). */
export function addDaysToKey(key: string, delta: number): string {
  const d = new Date(keyToUtcMs(key));
  d.setUTCDate(d.getUTCDate() + delta);
  return `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
