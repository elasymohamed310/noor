import { Capacitor } from '@capacitor/core';
import { daySlots, PRAYER_LABELS, type PrayerOptions } from './prayer';
import type { City, PrayerKey } from '../types';

export interface NotifSettings {
  enabled: boolean;
  prayers: Record<'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha', boolean>;
  /** true = Tobar adhan as the sound, false = normal short notification sound */
  adhanSound: boolean;
  adhkar: boolean;
}

export const DEFAULT_NOTIF: NotifSettings = {
  enabled: false,
  prayers: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
  adhanSound: true,
  adhkar: true,
};

export const CHANNEL_ADHAN = 'noor-adhan-tobar-v1';
export const CHANNEL_PRAYER = 'noor-prayer-v1';
export const CHANNEL_ADHKAR = 'noor-adhkar-v1';
export const ADHAN_SOUND = 'adhan_tobar.mp3';
export const DAYS_AHEAD = 14;

export interface PlannedNotification {
  id: number;
  at: Date;
  title: string;
  body: string;
  channelId: string;
}

/** Pure: which notifications should exist from `now` over the next DAYS_AHEAD days. */
export function buildSchedule(
  now: Date,
  city: City,
  options: PrayerOptions,
  settings: NotifSettings,
  days = DAYS_AHEAD,
): PlannedNotification[] {
  if (!settings.enabled) return [];
  const out: PlannedNotification[] = [];
  for (let d = 0; d < days; d++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 12, 0, 0);
    const slots = daySlots(date, city, options);
    const at = (key: PrayerKey) => slots.find((s) => s.key === key)!.at;
    const base = d * 10;
    (['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).forEach((key, i) => {
      if (!settings.prayers[key]) return;
      out.push({
        id: base + i + 1,
        at: at(key),
        title: `حان الآن وقت صلاة ${PRAYER_LABELS[key]}`,
        body: city.name,
        channelId: settings.adhanSound ? CHANNEL_ADHAN : CHANNEL_PRAYER,
      });
    });
    if (settings.adhkar) {
      out.push({
        id: base + 6,
        at: new Date(at('fajr').getTime() + 45 * 60000),
        title: 'أذكار الصباح',
        body: 'ابدأ يومك بذكر الله',
        channelId: CHANNEL_ADHKAR,
      });
      out.push({
        id: base + 7,
        at: new Date(at('asr').getTime() + 30 * 60000),
        title: 'أذكار المساء',
        body: 'وقت أذكار المساء',
        channelId: CHANNEL_ADHKAR,
      });
    }
  }
  return out.filter((n) => n.at.getTime() > now.getTime());
}

export const isNative = () => Capacitor.isNativePlatform();

export type NotifResult = 'unsupported' | 'denied' | 'ok' | 'exact-needed';

async function plugin() {
  return (await import('@capacitor/local-notifications')).LocalNotifications;
}

export async function ensurePermission(): Promise<NotifResult> {
  if (!isNative()) return 'unsupported';
  const ln = await plugin();
  let status = await ln.checkPermissions();
  if (status.display !== 'granted') status = await ln.requestPermissions();
  if (status.display !== 'granted') return 'denied';
  try {
    const exact = await ln.checkExactNotificationSetting();
    if (exact.exact_alarm !== 'granted') return 'exact-needed';
  } catch {
    /* older Android: no exact-alarm setting */
  }
  return 'ok';
}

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
    description: 'تذكير بأذكار الصباح والمساء',
    importance: 3,
    visibility: 1,
  });
}

/** Cancel everything and re-plan. Called on app start and whenever a setting that affects times changes. */
export async function syncNotifications(
  city: City,
  options: PrayerOptions,
  settings: NotifSettings,
): Promise<number> {
  if (!isNative()) return 0;
  const ln = await plugin();
  const pending = await ln.getPending();
  if (pending.notifications.length) await ln.cancel({ notifications: pending.notifications });
  if (!settings.enabled) return 0;
  await ensureChannels();
  const plan = buildSchedule(new Date(), city, options, settings);
  if (!plan.length) return 0;
  await ln.schedule({
    notifications: plan.map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      channelId: n.channelId,
      schedule: { at: n.at, allowWhileIdle: true },
    })),
  });
  return plan.length;
}
