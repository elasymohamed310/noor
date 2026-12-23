/**
 * One reminder per dhikr section, instead of one switch for all of them.
 *
 * Every section of public/data/adhkar.json (morning/evening, after-prayer,
 * sleep, waking, and the rest) carries its own reminder: its own switch, its
 * own anchor (a prayer time plus a minute offset, or a fixed clock time) and
 * its own persisted settings.
 *
 * Everything here is local: the times come from the same adhan calculation the
 * rest of the app uses, and the device schedules the notifications. No network
 * is involved at planning time or at fire time.
 */
import type { PrayerKey } from '../types';

export type DhikrReminderId =
  | 'morning'
  | 'evening'
  | 'afterPrayer'
  | 'sleep'
  | 'waking'
  | 'distress'
  | 'daily'
  | 'tasbih'
  | 'duas';

/** Where a reminder sits in the day. `everyPrayer` fires at each of the five prayers. */
export type DhikrAnchor = PrayerKey | 'everyPrayer' | 'clock';

export interface DhikrReminder {
  enabled: boolean;
  anchor: DhikrAnchor;
  /** minutes after the anchored prayer time (negative = before it); ignored when anchor is 'clock' */
  offset: number;
  /** "HH:MM" 24h local time, used when anchor is 'clock' */
  time: string;
}

export type DhikrReminders = Record<DhikrReminderId, DhikrReminder>;

export interface DhikrReminderMeta {
  /** the section title, exactly as it is in public/data/adhkar.json */
  section: string;
  /** 0-based index of that section in public/data/adhkar.json */
  sectionIndex: number;
  /** notification title */
  title: string;
  /** notification body */
  body: string;
  /** short label for the settings row */
  short: string;
}

export const DHIKR_REMINDER_ORDER: DhikrReminderId[] = [
  'morning',
  'evening',
  'afterPrayer',
  'sleep',
  'waking',
  'distress',
  'daily',
  'tasbih',
  'duas',
];

export const DHIKR_REMINDERS: Record<DhikrReminderId, DhikrReminderMeta> = {
  morning: {
    section: 'الصباح والمساء',
    sectionIndex: 0,
    title: 'أذكار الصباح',
    body: 'ابدأ يومك بذكر الله',
    short: 'أذكار الصباح',
  },
  evening: {
    section: 'الصباح والمساء',
    sectionIndex: 0,
    title: 'أذكار المساء',
    body: 'وقت أذكار المساء',
    short: 'أذكار المساء',
  },
  afterPrayer: {
    section: 'بعد الصلاة',
    sectionIndex: 1,
    title: 'أذكار بعد الصلاة',
    body: 'أذكار ما بعد الصلاة',
    short: 'أذكار بعد كل صلاة',
  },
  sleep: {
    section: 'النوم',
    sectionIndex: 2,
    title: 'أذكار النوم',
    body: 'اقفل يومك بأذكار النوم',
    short: 'أذكار النوم',
  },
  waking: {
    section: 'الاستيقاظ',
    sectionIndex: 3,
    title: 'أذكار الاستيقاظ',
    body: 'أذكار الاستيقاظ من النوم',
    short: 'أذكار الاستيقاظ',
  },
  distress: {
    section: 'الهم والكرب',
    sectionIndex: 4,
    title: 'أذكار الهم والكرب',
    body: 'لو ضايقك هم، الأذكار دي تريح القلب',
    short: 'أذكار الهم والكرب',
  },
  daily: {
    section: 'أذكار اليوم',
    sectionIndex: 5,
    title: 'أذكار اليوم',
    body: 'أذكار اليوم والليلة',
    short: 'أذكار اليوم',
  },
  tasbih: {
    section: 'التسبيح والاستغفار',
    sectionIndex: 6,
    title: 'التسبيح والاستغفار',
    body: 'دقيقة تسبيح واستغفار',
    short: 'التسبيح والاستغفار',
  },
  duas: {
    section: 'أدعية متفرقة',
    sectionIndex: 7,
    title: 'أدعية متفرقة',
    body: 'أدعية من السنة',
    short: 'أدعية متفرقة',
  },
};

export const ANCHOR_LABELS: Record<DhikrAnchor, string> = {
  fajr: 'الفجر',
  sunrise: 'الشروق',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
  everyPrayer: 'كل صلاة',
  clock: 'وقت ثابت',
};

/** The anchors the settings UI offers, in the order it shows them. */
export const ANCHOR_OPTIONS: DhikrAnchor[] = [
  'fajr',
  'dhuhr',
  'asr',
  'maghrib',
  'isha',
  'everyPrayer',
  'clock',
];

/**
 * Defaults keep the app's old behaviour: morning after Fajr and evening after
 * Asr were the only two dhikr notifications before this change. The new
 * sections start switched off, so nobody's phone starts buzzing five more
 * times a day without them asking.
 */
export const DEFAULT_DHIKR_REMINDERS: DhikrReminders = {
  morning: { enabled: true, anchor: 'fajr', offset: 45, time: '06:00' },
  evening: { enabled: true, anchor: 'asr', offset: 30, time: '18:00' },
  afterPrayer: { enabled: false, anchor: 'everyPrayer', offset: 10, time: '12:00' },
  sleep: { enabled: false, anchor: 'clock', offset: 0, time: '22:30' },
  waking: { enabled: false, anchor: 'clock', offset: 0, time: '06:30' },
  distress: { enabled: false, anchor: 'clock', offset: 0, time: '16:00' },
  daily: { enabled: false, anchor: 'clock', offset: 0, time: '13:00' },
  tasbih: { enabled: false, anchor: 'clock', offset: 0, time: '19:00' },
  duas: { enabled: false, anchor: 'clock', offset: 0, time: '20:30' },
};

/**
 * Dhikr reminders are planned over a shorter window than the prayers: Android
 * caps how many exact alarms one app may hold, and a month of nine reminders a
 * day would eat the whole budget. Two weeks is enough; opening the app re-plans.
 */
export const DHIKR_DAYS_AHEAD = 14;

/** Fill in anything a stored payload predates, without dropping what it has. */
export function normaliseDhikrReminders(stored: unknown): DhikrReminders {
  const out: DhikrReminders = { ...DEFAULT_DHIKR_REMINDERS };
  if (typeof stored !== 'object' || stored === null) return out;
  for (const id of DHIKR_REMINDER_ORDER) {
    const raw = (stored as Record<string, unknown>)[id];
    if (typeof raw !== 'object' || raw === null) continue;
    const value = raw as Record<string, unknown>;
    const fallback = DEFAULT_DHIKR_REMINDERS[id];
    const anchor =
      typeof value.anchor === 'string' && value.anchor in ANCHOR_LABELS
        ? (value.anchor as DhikrAnchor)
        : fallback.anchor;
    const time =
      typeof value.time === 'string' && /^\d{1,2}:\d{2}$/.test(value.time) ? value.time : fallback.time;
    out[id] = {
      enabled: typeof value.enabled === 'boolean' ? value.enabled : fallback.enabled,
      anchor,
      offset: typeof value.offset === 'number' && Number.isFinite(value.offset) ? value.offset : fallback.offset,
      time,
    };
  }
  return out;
}

/** Human-readable anchor line for a settings row, e.g. "بعد الفجر ٤٥ د" or "١٠:٣٠ م". */
export function describeReminder(reminder: DhikrReminder, toArabic = (v: string | number) => String(v)): string {
  if (reminder.anchor === 'clock') {
    const [h, m] = reminder.time.split(':').map(Number);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return ANCHOR_LABELS.clock;
    const suffix = h < 12 ? 'ص' : 'م';
    const hour12 = h % 12 === 0 ? 12 : h % 12;
    return `${toArabic(hour12)}:${String(m).padStart(2, '0')} ${suffix}`;
  }
  if (reminder.anchor === 'everyPrayer') {
    const mins = reminder.offset;
    return mins === 0 ? 'مع كل صلاة' : `بعد كل صلاة ${toArabic(Math.abs(mins))} د`;
  }
  const name = ANCHOR_LABELS[reminder.anchor];
  if (reminder.offset === 0) return `مع ${name}`;
  if (reminder.offset > 0) return `بعد ${name} ${toArabic(reminder.offset)} د`;
  return `قبل ${name} ${toArabic(Math.abs(reminder.offset))} د`;
}
