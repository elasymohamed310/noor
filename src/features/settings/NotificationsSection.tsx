import { useState } from 'react';
import { Card, SectionTitle } from '../../components/ui/Card';
import { useSettings } from '../../app/store';
import { PRAYER_LABELS } from '../../lib/prayer';
import {
  ensurePermission,
  isNative,
  openExactAlarmSettings,
  syncNotifications,
  type NotifResult,
} from '../../lib/notifications';

const KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

export function NotificationsSection() {
  const notif = useSettings((s) => s.notif);
  const setNotif = useSettings((s) => s.setNotif);
  const [status, setStatus] = useState<NotifResult | ''>('');
  const native = isNative();

  const toggleAll = async (enabled: boolean) => {
    if (enabled) {
      const result = await ensurePermission();
      setStatus(result);
      if (result === 'denied' || result === 'unsupported') return;
    }
    setNotif({ enabled });
  };

  const row = (label: string, on: boolean, onChange: (v: boolean) => void) => (
    <li className="flex items-center justify-between px-3 py-2">
      <span className="text-[13px]">{label}</span>
      <input
        type="checkbox"
        checked={on}
        onChange={(e) => onChange(e.target.checked)}
        className="h-5 w-5 accent-[var(--color-accent,#0f766e)]"
      />
    </li>
  );

  return (
    <div>
      <SectionTitle>الإشعارات والأذان</SectionTitle>
      <Card className="space-y-3">
        {!native && (
          <p className="rounded-[12px] bg-gold/10 p-2.5 text-[12px] text-muted">
            إشعارات الأذان بتشتغل في تطبيق الأندرويد (APK) بس. من المتصفح مش هتظهر والتطبيق مقفول.
          </p>
        )}
        <ul className="divide-y divide-line rounded-[12px] border border-line">
          {row('تفعيل إشعارات الصلاة والأذكار', notif.enabled, toggleAll)}
          {row('صوت الأذان (نصر الدين طوبار)', notif.adhanSound, (v) => setNotif({ adhanSound: v }))}
          {row('أذكار الصباح والمساء', notif.adhkar, (v) => setNotif({ adhkar: v }))}
        </ul>
        <ul className="divide-y divide-line rounded-[12px] border border-line">
          {KEYS.map((k) =>
            row(PRAYER_LABELS[k], notif.prayers[k], (v) =>
              setNotif({ prayers: { ...notif.prayers, [k]: v } }),
            ),
          )}
        </ul>
        {status === 'denied' && (
          <p className="text-[12px] text-danger">الإذن مرفوض. فعّل الإشعارات للتطبيق من إعدادات الموبايل.</p>
        )}
        {status === 'exact-needed' && (
          <button
            type="button"
            onClick={() => void openExactAlarmSettings()}
            className="w-full rounded-[12px] border border-accent px-3 py-2 text-[12.5px] text-accent"
          >
            اسمح بالمنبّهات الدقيقة (عشان الأذان يجي في وقته)
          </button>
        )}
        {native && (
          <p className="text-[11px] leading-relaxed text-muted">
            في موبايلات شاومي: فعّل «التشغيل التلقائي» وخلّي توفير البطارية للتطبيق «بدون قيود»، وإلا النظام ممكن يمنع الأذان.
          </p>
        )}
      </Card>
    </div>
  );
}

export async function resync(): Promise<number> {
  const s = useSettings.getState();
  return syncNotifications(
    s.city,
    { method: s.method, madhab: s.madhab, adjustments: s.adjustments },
    s.notif,
  );
}
