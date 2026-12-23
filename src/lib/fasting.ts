/**
 * Fasting reminders: the white days (13, 14, 15 of the hijri month) and the
 * optional Monday/Thursday fast.
 *
 * The day comes from the hijri conversion the calendar screen already uses
 * (`hijriNumbers`, Umm al-Qura, with the user's own day offset) — never from
 * the Gregorian 13th-15th, which would land on the wrong days.
 *
 * Both switches start off: a new reminder must not start arriving on a phone
 * that never asked for it.
 */
import { HIJRI_MONTHS, hijriNumbers } from './hijri';
import { toArabicDigits } from './format';

export type FastingKind = 'white' | 'monday' | 'thursday';

export interface FastingSetting {
  /** 13, 14 and 15 of the hijri month */
  whiteDays: boolean;
  /** Monday and Thursday */
  weekdays: boolean;
  /** where in the day the reminder sits: after Fajr (the default) or a fixed clock time */
  anchor: 'fajr' | 'clock';
  /** minutes after Fajr when anchor is 'fajr' */
  offset: number;
  /** "HH:MM" local time when anchor is 'clock' */
  time: string;
}

export const WHITE_DAYS: number[] = [13, 14, 15];

export const DEFAULT_FASTING: FastingSetting = {
  whiteDays: false,
  weekdays: false,
  anchor: 'fajr',
  offset: 30,
  time: '05:30',
};

export interface FastingReminder {
  kind: FastingKind;
  title: string;
  body: string;
}

const clockTime = /^\d{1,2}:\d{2}$/;

/** Fill in anything a stored payload predates or holds badly, without dropping the rest. */
export function normaliseFasting(stored: unknown): FastingSetting {
  const raw = (typeof stored === 'object' && stored !== null ? stored : {}) as Record<string, unknown>;
  return {
    whiteDays: typeof raw.whiteDays === 'boolean' ? raw.whiteDays : DEFAULT_FASTING.whiteDays,
    weekdays: typeof raw.weekdays === 'boolean' ? raw.weekdays : DEFAULT_FASTING.weekdays,
    anchor: raw.anchor === 'clock' || raw.anchor === 'fajr' ? raw.anchor : DEFAULT_FASTING.anchor,
    offset:
      typeof raw.offset === 'number' && Number.isFinite(raw.offset) && raw.offset >= 0
        ? Math.round(raw.offset)
        : DEFAULT_FASTING.offset,
    time: typeof raw.time === 'string' && clockTime.test(raw.time) ? raw.time : DEFAULT_FASTING.time,
  };
}

/** Which fasting day a date is, in the hijri calendar, with the user's day offset. */
export function fastingKind(date: Date, hijriOffset = 0): FastingKind | null {
  const h = hijriNumbers(date, hijriOffset);
  if (WHITE_DAYS.includes(h.day)) return 'white';
  const weekday = date.getDay();
  if (weekday === 1) return 'monday';
  if (weekday === 4) return 'thursday';
  return null;
}

/**
 * The reminder this date gets, honouring both switches.
 *
 * A Monday that is also a white day is one fast, so it gets one reminder: the
 * white-day one when that switch is on, otherwise the weekday one. Two
 * notifications at the same minute for the same fast would just be noise.
 */
export function fastingReminder(
  date: Date,
  setting: FastingSetting,
  hijriOffset = 0,
): FastingReminder | null {
  const h = hijriNumbers(date, hijriOffset);
  const month = HIJRI_MONTHS[h.month - 1] ?? '';
  // a day can be both: the white day wins when that switch is on, and the
  // weekday reminder still applies when only that switch is
  if (WHITE_DAYS.includes(h.day) && setting.whiteDays) {
    return {
      kind: 'white',
      title: 'الأيام البيض',
      body: `النهارده ${toArabicDigits(h.day)} ${month} هجري — يوم من الأيام البيض`,
    };
  }
  const weekday = date.getDay();
  if (weekday !== 1 && weekday !== 4) return null;
  if (!setting.weekdays) return null;
  return {
    kind: weekday === 1 ? 'monday' : 'thursday',
    title: weekday === 1 ? 'صيام الاثنين' : 'صيام الخميس',
    body: `النهارده ${weekday === 1 ? 'الاثنين' : 'الخميس'} — صيام تطوّع`,
  };
}

/**
 * When on that day the reminder fires: a fixed clock time, or `offset` minutes
 * after Fajr. Null when the setting holds an unreadable time.
 */
export function fastingReminderAt(date: Date, setting: FastingSetting, fajrAt: Date): Date | null {
  if (setting.anchor === 'clock') {
    const [h, m] = setting.time.split(':').map(Number);
    if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
    return new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, m, 0, 0);
  }
  return new Date(fajrAt.getTime() + setting.offset * 60000);
}
