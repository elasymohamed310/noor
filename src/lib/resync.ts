import { useSettings } from '../app/store';
import { syncNotifications } from './notifications';

/**
 * Re-plan notifications from the live store values.
 *
 * `hijriOffset` is read here rather than passed in so every caller (settings
 * toggles, app start, foreground) plans the fasting reminders on the same hijri
 * day the calendar screen shows.
 */
export async function resync(): Promise<number> {
  const s = useSettings.getState();
  return syncNotifications(
    s.city,
    { method: s.method, madhab: s.madhab, adjustments: s.adjustments },
    s.notif,
    s.hijriOffset,
  );
}
