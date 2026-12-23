import { useSettings } from '../app/store';
import { syncNotifications } from './notifications';

/** Re-plan notifications from the live store values. */
export async function resync(): Promise<number> {
  const s = useSettings.getState();
  return syncNotifications(
    s.city,
    { method: s.method, madhab: s.madhab, adjustments: s.adjustments },
    s.notif,
  );
}
