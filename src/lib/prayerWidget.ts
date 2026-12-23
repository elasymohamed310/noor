/**
 * The home-screen prayer widget, app side.
 *
 * The app computes the upcoming prayer times locally with the same adhan
 * calculation every other screen uses, hands them to the small native plugin
 * (NoorWidget) and the native widget draws the next prayer and counts down to
 * it. Nothing here fetches anything: with no network at all, the widget still
 * shows the next prayer from the times the app last computed, and the native
 * side rolls over to the following one by itself.
 */
import { Capacitor, registerPlugin } from '@capacitor/core';
import { daySlots, PRAYER_LABELS, type PrayerOptions } from './prayer';
import type { City, PrayerKey } from '../types';

export interface WidgetPrayer {
  /** prayer key, e.g. "fajr" */
  k: PrayerKey;
  /** Arabic label, e.g. "الفجر" */
  l: string;
  /** epoch ms of the prayer time */
  t: number;
}

/** Days of prayer times handed to the widget. Seven covers a week without opening the app. */
export const WIDGET_DAYS = 7;

/** Pure: the prayer times the widget may need, soonest first. */
export function widgetSchedule(
  now: Date,
  city: City,
  options: PrayerOptions,
  days = WIDGET_DAYS,
): WidgetPrayer[] {
  const out: WidgetPrayer[] = [];
  for (let d = 0; d < days; d++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 12, 0, 0);
    for (const slot of daySlots(date, city, { ...options, rounding: 'none' })) {
      if (!slot.isPrayer) continue;
      out.push({ k: slot.key, l: PRAYER_LABELS[slot.key], t: slot.at.getTime() });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

/** Pure: the next prayer after `now`, or null when the cached schedule has run out. */
export function nextWidgetPrayer(schedule: WidgetPrayer[], now: Date): WidgetPrayer | null {
  return schedule.find((p) => p.t > now.getTime()) ?? null;
}

const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

/** Arabic-Indic digits, the way the rest of the app prints numbers. */
export function widgetDigits(value: number | string): string {
  return String(value).replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)]);
}

/** "٠٥:١٣" from an epoch ms, in the device's own timezone. */
export function widgetClock(at: number): string {
  const d = new Date(at);
  return widgetDigits(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
}

/** "باقي ٢ س ٥ د" style label; pure so it can be tested. */
export function widgetCountdown(remainingMs: number): string {
  if (remainingMs <= 0) return 'دلوقتي';
  const totalMinutes = Math.floor(remainingMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours <= 0) return `باقي ${widgetDigits(minutes)} د`;
  return `باقي ${widgetDigits(hours)} س ${widgetDigits(minutes)} د`;
}

interface NoorWidgetPlugin {
  update(options: { prayers: string }): Promise<{ ok: boolean }>;
  clear(): Promise<void>;
}

export const NoorWidget = registerPlugin<NoorWidgetPlugin>('NoorWidget');

/** The widget only exists in the Android build. */
export const widgetSupported = (): boolean => Capacitor.getPlatform() === 'android';

/**
 * Hands the current schedule to the widget. Returns what actually happened so
 * the settings screen can say so instead of pretending.
 */
export async function pushPrayerWidget(
  city: City,
  options: PrayerOptions,
): Promise<'updated' | 'unsupported' | 'error'> {
  if (!widgetSupported()) return 'unsupported';
  try {
    await NoorWidget.update({ prayers: JSON.stringify(widgetSchedule(new Date(), city, options)) });
    return 'updated';
  } catch {
    return 'error';
  }
}
