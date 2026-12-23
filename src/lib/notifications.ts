import { Capacitor } from '@capacitor/core';
import { daySlots, PRAYER_LABELS, type PrayerOptions } from './prayer';
import {
  DEFAULT_DHIKR_REMINDERS,
  DHIKR_DAYS_AHEAD,
  DHIKR_REMINDERS,
  DHIKR_REMINDER_ORDER,
  normaliseDhikrReminders,
  type DhikrReminders,
} from './dhikrReminders';
import {
  DEFAULT_FASTING,
  fastingReminder,
  fastingReminderAt,
  normaliseFasting,
  type FastingSetting,
} from './fasting';
import {
  DEFAULT_PRE_PRAYER,
  normalisePrePrayer,
  prePrayerTitle,
  type PrePrayerSetting,
} from './prePrayer';
import { CALENDAR_DEST, HOME_DEST, KHATMA_DEST, adhkarDest, destPath, type NotifDest } from './notifDest';
import { toArabicDigits } from './format';
import { DEFAULT_RAMADAN, isRamadan, normaliseRamadan, ramadanTimes, type RamadanSetting } from './ramadan';
import type { City, PrayerKey } from '../types';

export interface NotifSettings {
  enabled: boolean;
  prayers: Record<'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha', boolean>;
  /** true = Tobar adhan as the sound, false = normal short notification sound */
  adhanSound: boolean;
  /** master switch for every dhikr reminder below */
  adhkar: boolean;
  /** one reminder per dhikr section; anything missing falls back to DEFAULT_DHIKR_REMINDERS */
  dhikrReminders?: DhikrReminders;
  /** optional khatma wird reminder: off until the user turns it on and picks a time */
  khatma?: { enabled: boolean; time: string };
  /** optional reminder a few minutes before each prayer; off by default */
  prePrayer?: PrePrayerSetting;
  /** optional fasting reminders (white days, Monday/Thursday); both switches off by default */
  fasting?: FastingSetting;
  /** Ramadan imsak reminder; only ever fires inside Ramadan, off by default */
  ramadan?: RamadanSetting;
}

export const DEFAULT_KHATMA = { enabled: false, time: '20:00' };

export const DEFAULT_NOTIF: NotifSettings = {
  enabled: false,
  prayers: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
  adhanSound: true,
  adhkar: true,
  dhikrReminders: DEFAULT_DHIKR_REMINDERS,
  khatma: DEFAULT_KHATMA,
  prePrayer: DEFAULT_PRE_PRAYER,
  fasting: DEFAULT_FASTING,
  ramadan: DEFAULT_RAMADAN,
};

export const CHANNEL_ADHAN = 'noor-adhan-tobar-v1';
export const CHANNEL_PRAYER = 'noor-prayer-v1';
export const CHANNEL_ADHKAR = 'noor-adhkar-v1';
export const ADHAN_SOUND = 'adhan_tobar.mp3';
/** Days planned ahead. 30 days x 7 slots = 210 alarms (Android's per-app alarm cap is higher; verify on device). */
export const DAYS_AHEAD = 30;
/**
 * Ids are laid out per day: `day * ID_STRIDE` plus a slot inside the day.
 * 1-5   the five prayers
 * 6     the khatma wird
 * 7-15  one per dhikr section
 * 16-20 the after-prayer reminder at each prayer
 * 21-25 the reminder before each prayer (same order as 1-5)
 * 26-28 the fasting reminders: white day, Monday, Thursday
 * 29-40 unused, kept free for the next reminders
 *
 * Never reuse a slot: an id is how a re-plan finds and replaces the alarm it
 * scheduled before, so two reminders sharing one id would cancel each other.
 */
export const ID_STRIDE = 40;

/** Slots 21-25, one per prayer, in the same order as the prayers themselves. */
export const PRE_PRAYER_SLOT: Record<'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha', number> = {
  fajr: 21,
  dhuhr: 22,
  asr: 23,
  maghrib: 24,
  isha: 25,
};

/** Slots 26-28, one per fasting reminder kind. */
export const FASTING_SLOT = { white: 26, monday: 27, thursday: 28 } as const;

/**
 * The pre-prayer reminder is planned over the same two-week window as the dhikr
 * reminders rather than the full 30 days: five extra alarms a day for a month
 * would push a phone with every reminder on past Android's ~500 pending alarms
 * per app. Opening the app re-plans, and the settings screen already asks for
 * that once every two weeks.
 */
export const PRE_PRAYER_DAYS_AHEAD = DHIKR_DAYS_AHEAD;
/** Id of the manual test notification; never planned, never cancelled by a re-plan. */
export const TEST_NOTIFICATION_ID = 900001;

export interface PlannedNotification {
  id: number;
  at: Date;
  title: string;
  body: string;
  channelId: string;
  /** prayer times want an exact alarm; adhkar reminders do not */
  exact: boolean;
  /** where a tap on this notification opens the app (lib/notifDest.ts) */
  dest: NotifDest;
}

/** Pure: which notifications should exist from `now` over the next DAYS_AHEAD days. */
export function buildSchedule(
  now: Date,
  city: City,
  options: PrayerOptions,
  settings: NotifSettings,
  days = DAYS_AHEAD,
  /** the user's own hijri day offset, so the fasting days match their calendar */
  hijriOffset = 0,
): PlannedNotification[] {
  if (!settings.enabled) return [];
  const out: PlannedNotification[] = [];
  // a stored payload from before a section existed has no entry for it: fill it in
  const reminders = normaliseDhikrReminders(settings.dhikrReminders ?? DEFAULT_DHIKR_REMINDERS);
  const ramadan = normaliseRamadan(settings.ramadan);
  const prePrayer = normalisePrePrayer(settings.prePrayer);
  const fasting = normaliseFasting(settings.fasting);
  for (let d = 0; d < days; d++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 12, 0, 0);
    // alarms fire at the exact computed second, not at the rounded-up display minute
    const slots = daySlots(date, city, { ...options, rounding: 'none' });
    const slotAt = (key: PrayerKey) => slots.find((s) => s.key === key)!.at;
    const base = d * ID_STRIDE;
    (['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).forEach((key, i) => {
      if (!settings.prayers[key]) return;
      out.push({
        id: base + i + 1,
        at: slotAt(key),
        title: `حان الآن وقت صلاة ${PRAYER_LABELS[key]}`,
        body: city.name,
        channelId: settings.adhanSound ? CHANNEL_ADHAN : CHANNEL_PRAYER,
        exact: true,
        dest: HOME_DEST,
      });
      // the reminder before the same prayer: same per-prayer switch, the short
      // prayer channel (never the adhan sound), and an exact alarm like the prayer
      if (prePrayer.enabled && d < PRE_PRAYER_DAYS_AHEAD) {
        out.push({
          id: base + PRE_PRAYER_SLOT[key],
          at: new Date(slotAt(key).getTime() - prePrayer.minutes * 60000),
          title: prePrayerTitle(prePrayer.minutes, key, toArabicDigits),
          body: city.name,
          channelId: CHANNEL_PRAYER,
          exact: true,
          dest: HOME_DEST,
        });
      }
    });
    // one reminder per dhikr section, each with its own switch, anchor and offset
    if (settings.adhkar && d < DHIKR_DAYS_AHEAD) {
      DHIKR_REMINDER_ORDER.forEach((id, index) => {
        const reminder = reminders[id];
        if (!reminder?.enabled) return;
        const meta = DHIKR_REMINDERS[id];
        const push = (at: Date, body = meta.body) =>
          out.push({
            id: base + 7 + index,
            at,
            title: meta.title,
            body,
            channelId: CHANNEL_ADHKAR,
            exact: false,
            dest: adhkarDest(meta.sectionIndex),
          });

        if (reminder.anchor === 'everyPrayer') {
          (['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).forEach((key, i) => {
            out.push({
              id: base + 16 + i,
              at: new Date(slotAt(key).getTime() + reminder.offset * 60000),
              title: meta.title,
              body: `بعد صلاة ${PRAYER_LABELS[key]}`,
              channelId: CHANNEL_ADHKAR,
              exact: false,
              dest: adhkarDest(meta.sectionIndex),
            });
          });
          return;
        }
        if (reminder.anchor === 'clock') {
          const [h, m] = reminder.time.split(':').map(Number);
          if (!Number.isFinite(h) || !Number.isFinite(m)) return;
          push(new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, m, 0, 0));
          return;
        }
        push(new Date(slotAt(reminder.anchor).getTime() + reminder.offset * 60000));
      });
    }
    // Ramadan only: an imsak reminder before Fajr. Outside Ramadan nothing is planned at all,
    // so the reminder can never fire in another month.
    if (ramadan.imsak && isRamadan(date, hijriOffset)) {
      const { imsak } = ramadanTimes(date, city, options, ramadan.minutesBefore);
      out.push({
        id: base + 29,
        at: imsak,
        title: 'الإمساك',
        body: `فاضل ${ramadan.minutesBefore} دقيقة على الفجر`,
        channelId: CHANNEL_PRAYER,
        exact: false,
        dest: HOME_DEST,
      });
    }

    const khatma = settings.khatma ?? DEFAULT_KHATMA;
    const [kh, km] = khatma.time.split(':').map(Number);
    if (khatma.enabled && Number.isFinite(kh) && Number.isFinite(km)) {
      const at = new Date(date.getFullYear(), date.getMonth(), date.getDate(), kh, km, 0, 0);
      // never land in the same minute as another dhikr reminder
      const clash = out.some((n) => n.at.getTime() === at.getTime());
      if (!clash) {
        out.push({
          id: base + 6,
          at,
          title: 'ورد الختمة',
          body: 'افتح الختمة واقرا ورد النهارده',
          channelId: CHANNEL_ADHKAR,
          exact: false,
          dest: KHATMA_DEST,
        });
      }
    }
    // fasting: the white days and the Monday/Thursday fast, in the user's own hijri calendar
    const fastingDay = fastingReminder(date, fasting, hijriOffset);
    if (fastingDay) {
      const at = fastingReminderAt(date, fasting, slotAt('fajr'));
      if (at) {
        out.push({
          id: base + FASTING_SLOT[fastingDay.kind],
          at,
          title: fastingDay.title,
          body: fastingDay.body,
          channelId: CHANNEL_ADHKAR,
          exact: false,
          dest: CALENDAR_DEST,
        });
      }
    }
  }
  return out.filter((n) => n.at.getTime() > now.getTime());
}

export const isNative = () => Capacitor.isNativePlatform();

export type NotifResult = 'unsupported' | 'denied' | 'ok' | 'exact-needed';

async function plugin() {
  return (await import('@capacitor/local-notifications')).LocalNotifications;
}

/** true / false, or 'unknown' when the phone cannot tell (then we plan inexact, never prompt). */
export type ExactState = 'granted' | 'denied' | 'unknown';

export async function exactAlarmState(): Promise<ExactState> {
  if (!isNative()) return 'unknown';
  try {
    const ln = await plugin();
    const r = await ln.checkExactNotificationSetting();
    return r.exact_alarm === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'unknown';
  }
}

/** Asks for the notification permission (user action). Never opens the exact-alarm screen by itself. */
export async function ensurePermission(): Promise<NotifResult> {
  if (!isNative()) return 'unsupported';
  const ln = await plugin();
  let status = await ln.checkPermissions();
  if (status.display !== 'granted') status = await ln.requestPermissions();
  if (status.display !== 'granted') return 'denied';
  return (await exactAlarmState()) === 'denied' ? 'exact-needed' : 'ok';
}

/** Opens the system "Alarms & reminders" screen. Only called from a button the user taps. */
export async function openExactAlarmSettings() {
  if (!isNative()) return;
  const ln = await plugin();
  await ln.changeExactNotificationSetting();
}

async function ensureChannels() {
  const ln = await plugin();
  await ln.createChannel({
    id: CHANNEL_ADHAN,
    name: 'الأذان (نصر الدين طوبار)',
    description: 'صوت الأذان عند دخول وقت الصلاة',
    sound: ADHAN_SOUND,
    importance: 5,
    visibility: 1,
    vibration: true,
  });
  await ln.createChannel({
    id: CHANNEL_PRAYER,
    name: 'تنبيه الصلاة',
    description: 'تنبيه قصير عند دخول وقت الصلاة',
    importance: 4,
    visibility: 1,
    vibration: true,
  });
  await ln.createChannel({
    id: CHANNEL_ADHKAR,
    name: 'الأذكار',
    description: 'تذكير بالأذكار والصيام',
    importance: 3,
    visibility: 1,
  });
}

// ---------- sync status (small separate localStorage record, not part of the zustand store) ----------

export interface NotifSyncStatus {
  /** epoch ms of the last planned notification, 0 if none */
  scheduledUntil: number;
  count: number;
  exact: ExactState;
  lastSyncAt: number;
  lastSyncError: string | null;
  /** id -> signature of what is currently scheduled, used to skip unchanged items */
  signatures: Record<string, string>;
}

const STATUS_KEY = 'noor-notif-status';
const EMPTY_STATUS: NotifSyncStatus = {
  scheduledUntil: 0,
  count: 0,
  exact: 'unknown',
  lastSyncAt: 0,
  lastSyncError: null,
  signatures: {},
};

export function readSyncStatus(): NotifSyncStatus {
  try {
    const raw = localStorage.getItem(STATUS_KEY);
    return raw ? { ...EMPTY_STATUS, ...JSON.parse(raw) } : { ...EMPTY_STATUS };
  } catch {
    return { ...EMPTY_STATUS };
  }
}

const statusListeners = new Set<() => void>();
export const subscribeSyncStatus = (fn: () => void) => {
  statusListeners.add(fn);
  return () => statusListeners.delete(fn);
};
let statusSnapshot: NotifSyncStatus | null = null;
export const getSyncStatusSnapshot = (): NotifSyncStatus => (statusSnapshot ??= readSyncStatus());

function writeSyncStatus(next: NotifSyncStatus) {
  statusSnapshot = next;
  try {
    localStorage.setItem(STATUS_KEY, JSON.stringify(next));
  } catch {
    /* storage full or unavailable: the in-memory snapshot still serves this session */
  }
  statusListeners.forEach((fn) => fn());
}

/** Days left before the planned notifications run out (0 when none). */
export function daysOfCoverage(status: NotifSyncStatus, now = new Date()): number {
  if (!status.scheduledUntil) return 0;
  return Math.max(0, Math.floor((status.scheduledUntil - now.getTime()) / 86400000));
}

// ---------- safe re-planning ----------

export const planSignature = (n: PlannedNotification, exactGranted: boolean) =>
  `${n.at.getTime()}|${n.channelId}|${n.title}|${n.body}|${destPath(n.dest)}|${
    n.exact && exactGranted ? 'x' : 'i'
  }`;

/**
 * Pure. Which planned items must be (re)scheduled and which pending ids are stale.
 * An item that is still pending with an identical signature is left alone, so a
 * re-plan does not touch (or dismiss) notifications that are already correct.
 */
export function diffPlan(
  plan: PlannedNotification[],
  pendingIds: ReadonlySet<number>,
  signatures: Record<string, string>,
  exactGranted: boolean,
): { toSchedule: PlannedNotification[]; staleIds: number[] } {
  const planIds = new Set(plan.map((n) => n.id));
  const toSchedule = plan.filter(
    (n) => !pendingIds.has(n.id) || signatures[String(n.id)] !== planSignature(n, exactGranted),
  );
  const staleIds = [...pendingIds].filter((id) => !planIds.has(id) && id !== TEST_NOTIFICATION_ID);
  return { toSchedule, staleIds };
}

async function runSync(
  city: City,
  options: PrayerOptions,
  settings: NotifSettings,
  hijriOffset: number,
): Promise<number> {
  const prev = readSyncStatus();
  try {
    const ln = await plugin();
    const pending = await ln.getPending();
    const pendingIds = new Set(pending.notifications.map((n) => n.id));

    if (!settings.enabled) {
      const ids = [...pendingIds].filter((id) => id !== TEST_NOTIFICATION_ID);
      if (ids.length) await ln.cancel({ notifications: ids.map((id) => ({ id })) });
      writeSyncStatus({ ...prev, scheduledUntil: 0, count: 0, signatures: {}, lastSyncAt: Date.now(), lastSyncError: null });
      return 0;
    }

    const perm = await ln.checkPermissions();
    if (perm.display !== 'granted') {
      // keep what is scheduled, tell the user, never prompt from a background re-plan
      throw new Error('notification-permission-not-granted');
    }

    await ensureChannels();
    const exact = await exactAlarmState();
    const exactGranted = exact === 'granted';
    const plan = buildSchedule(new Date(), city, options, settings, DAYS_AHEAD, hijriOffset);
    const { toSchedule, staleIds } = diffPlan(plan, pendingIds, prev.signatures, exactGranted);

    // 1. schedule first (the plugin replaces an existing id), 2. only then remove stale ones.
    if (toSchedule.length) {
      await ln.schedule({
        notifications: toSchedule.map((n) => ({
          id: n.id,
          title: n.title,
          body: n.body,
          channelId: n.channelId,
          schedule: { at: n.at, allowWhileIdle: true },
          // exact only when the phone already allows it: otherwise the plugin would open the settings screen
          isExactNotification: n.exact && exactGranted,
          // a tap opens the screen this reminder is about
          extra: n.dest,
        })),
      });
    }
    if (staleIds.length) await ln.cancel({ notifications: staleIds.map((id) => ({ id })) });

    const signatures: Record<string, string> = {};
    plan.forEach((n) => (signatures[String(n.id)] = planSignature(n, exactGranted)));
    writeSyncStatus({
      scheduledUntil: plan.length ? Math.max(...plan.map((n) => n.at.getTime())) : 0,
      count: plan.length,
      exact,
      lastSyncAt: Date.now(),
      lastSyncError: null,
      signatures,
    });
    return plan.length;
  } catch (err) {
    // keep the previous schedule and signatures; surface the error in settings
    writeSyncStatus({
      ...prev,
      lastSyncAt: Date.now(),
      lastSyncError: err instanceof Error ? err.message : String(err),
    });
    throw err;
  }
}

type SyncArgs = [City, PrayerOptions, NotifSettings, number];

let running: Promise<unknown> | null = null;
let queued: { promise: Promise<number>; args: SyncArgs } | null = null;

/**
 * Re-plan notifications. Calls never overlap: while one runs, further calls
 * collapse into a single follow-up run that uses the newest arguments.
 *
 * `hijriOffset` is the user's own hijri day offset; the fasting reminders need it
 * so they land on the day his calendar shows, and it never changes a prayer time.
 */
export function syncNotifications(
  city: City,
  options: PrayerOptions,
  settings: NotifSettings,
  hijriOffset = 0,
): Promise<number> {
  if (!isNative()) return Promise.resolve(0);
  if (!running) {
    const p = runSync(city, options, settings, hijriOffset);
    running = p.finally(() => {
      running = null;
    });
    running.catch(() => undefined);
    return p;
  }
  if (queued) {
    queued.args = [city, options, settings, hijriOffset];
    return queued.promise;
  }
  const entry: { promise: Promise<number>; args: SyncArgs } = {
    args: [city, options, settings, hijriOffset],
    promise: undefined as unknown as Promise<number>,
  };
  entry.promise = running
    .catch(() => undefined)
    .then(() => {
      queued = null;
      return syncNotifications(...entry.args);
    });
  queued = entry;
  return entry.promise;
}

/** A real notification 15 s from now, on the same channel, sound and exactness as prayer notifications. */
export async function sendTestNotification(
  settings: NotifSettings,
  delaySeconds = 15,
): Promise<{ ok: boolean; at?: Date; reason?: string }> {
  if (!isNative()) return { ok: false, reason: 'unsupported' };
  const ln = await plugin();
  let perm = await ln.checkPermissions();
  if (perm.display !== 'granted') perm = await ln.requestPermissions();
  if (perm.display !== 'granted') return { ok: false, reason: 'denied' };
  await ensureChannels();
  const exactGranted = (await exactAlarmState()) === 'granted';
  const at = new Date(Date.now() + delaySeconds * 1000);
  await ln.schedule({
    notifications: [
      {
        id: TEST_NOTIFICATION_ID,
        title: 'اختبار إشعار نور',
        body: 'لو سمعت الصوت وشفت الإشعار يبقى الإشعارات شغالة على موبايلك',
        channelId: settings.adhanSound ? CHANNEL_ADHAN : CHANNEL_PRAYER,
        schedule: { at, allowWhileIdle: true },
        isExactNotification: exactGranted,
        extra: HOME_DEST,
      },
    ],
  });
  return { ok: true, at };
}
