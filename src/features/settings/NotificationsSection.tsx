import { useEffect, useState, useSyncExternalStore } from 'react';
import { Card, SectionTitle } from '../../components/ui/Card';
import { useSettings } from '../../app/store';
import { PRAYER_LABELS } from '../../lib/prayer';
import { DhikrRemindersSection, PrayerWidgetCard } from './DhikrRemindersSection';
import { PrePrayerFastingSection } from './PrePrayerFastingSection';
import { resync } from '../../lib/resync';
import { DEFAULT_RAMADAN, IMSAK_MAX, IMSAK_MIN, normaliseRamadan } from '../../lib/ramadan';
import {
  DEFAULT_KHATMA,
  daysOfCoverage,
  ensurePermission,
  exactAlarmState,
  getSyncStatusSnapshot,
  isNative,
  openExactAlarmSettings,
  sendTestNotification,
  subscribeSyncStatus,
  type ExactState,
  type NotifResult,
} from '../../lib/notifications';

const KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

export function NotificationsSection({ bare = false }: { bare?: boolean } = {}) {
  const notif = useSettings((s) => s.notif);
  const setNotif = useSettings((s) => s.setNotif);
  // a stored payload from before this setting existed has no khatma block
  const khatma = notif.khatma ?? DEFAULT_KHATMA;
  const ramadan = normaliseRamadan(notif.ramadan ?? DEFAULT_RAMADAN);
  const [status, setStatus] = useState<NotifResult | ''>('');
  const native = isNative();
  const sync = useSyncExternalStore(subscribeSyncStatus, getSyncStatusSnapshot);
  const [exact, setExact] = useState<ExactState>('unknown');
  const [testMsg, setTestMsg] = useState('');

  useEffect(() => {
    if (!native) return;
    const refresh = () => void exactAlarmState().then(setExact);
    refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, [native]);

  const runTest = async () => {
    setTestMsg('');
    try {
      const r = await sendTestNotification(notif);
      setTestMsg(
        r.ok
          ? 'اتجدول إشعار تجريبي بعد ١٥ ثانية. اقفل الشاشة أو اخرج من التطبيق وانتظر.'
          : r.reason === 'denied'
            ? 'إذن الإشعارات مرفوض. فعّله من إعدادات الموبايل.'
            : 'الاختبار مش متاح هنا.',
      );
    } catch {
      setTestMsg('تعذّر جدولة الإشعار التجريبي.');
    }
  };

  const coverage = daysOfCoverage(sync);

  const toggleAll = async (enabled: boolean) => {
    if (enabled) {
      const result = await ensurePermission();
      setStatus(result);
      if (result === 'denied' || result === 'unsupported') return;
    }
    setNotif({ enabled });
  };

  const row = (label: string, on: boolean, onChange: (v: boolean) => void) => (
    <li>
      <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 px-3">
        <span className="text-[13px]">{label}</span>
        <span className="relative inline-flex h-6 w-11 shrink-0 items-center">
          <input
            type="checkbox"
            checked={on}
            onChange={(e) => onChange(e.target.checked)}
            className="peer sr-only"
          />
          <span
            aria-hidden
            className="absolute inset-0 rounded-full bg-line transition-colors peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"
          />
          <span
            aria-hidden
            className="absolute start-[2px] h-5 w-5 rounded-full bg-white shadow transition-all peer-checked:start-[22px]"
          />
        </span>
      </label>
    </li>
  );

  return (
    <div>
      {!bare && <SectionTitle>الإشعارات والأذان</SectionTitle>}
      <Card className="space-y-3">
        {!native && (
          <p className="rounded-[12px] bg-gold/10 p-2.5 text-[12px] text-muted">
            إشعارات الأذان بتشتغل في تطبيق الأندرويد (APK) بس. من المتصفح مش هتظهر والتطبيق مقفول.
          </p>
        )}
        <ul className="divide-y divide-line rounded-[12px] border border-line">
          {row('تفعيل إشعارات الصلاة والأذكار', notif.enabled, toggleAll)}
          {row('صوت الأذان (نصر الدين طوبار)', notif.adhanSound, (v) => setNotif({ adhanSound: v }))}
          {row('تذكيرات الأذكار', notif.adhkar, (v) => {
            setNotif({ adhkar: v });
            void resync();
          })}
          {row('تذكير ورد الختمة', khatma.enabled, (v) => {
            setNotif({ khatma: { ...khatma, enabled: v } });
            void resync();
          })}
          {khatma.enabled && (
            <li className="flex min-h-[44px] items-center justify-between gap-3 px-3">
              <span className="text-[13px]">وقت التذكير</span>
              <input
                type="time"
                aria-label="وقت تذكير ورد الختمة"
                value={khatma.time}
                onChange={(e) => {
                  setNotif({ khatma: { ...khatma, time: e.target.value } });
                  void resync();
                }}
                className="rounded-[10px] border border-line bg-card px-2 py-1.5 text-[13px]"
              />
            </li>
          )}
        </ul>
        {notif.adhkar && (
          <div className="space-y-2">
            <p className="text-[12px] text-muted">كل قسم من الأذكار بتذكيره لوحده:</p>
            <DhikrRemindersSection />
          </div>
        )}
        <ul className="divide-y divide-line rounded-[12px] border border-line">
          {row('تنبيه الإمساك (رمضان فقط)', ramadan.imsak, (v) => {
            setNotif({ ramadan: { ...ramadan, imsak: v } });
            void resync();
          })}
          {ramadan.imsak && (
            <li className="flex min-h-[44px] items-center justify-between gap-3 px-3">
              <span className="text-[13px]">قبل الفجر بـ</span>
              <span className="flex items-center gap-1.5">
                <input
                  type="number"
                  aria-label="دقايق الإمساك قبل الفجر"
                  min={IMSAK_MIN}
                  max={IMSAK_MAX}
                  value={ramadan.minutesBefore}
                  onChange={(e) => {
                    const value = Math.min(IMSAK_MAX, Math.max(IMSAK_MIN, Number(e.target.value) || IMSAK_MIN));
                    setNotif({ ramadan: { ...ramadan, minutesBefore: value } });
                    void resync();
                  }}
                  className="num w-16 rounded-[10px] border border-line bg-card px-2 py-1 text-center"
                />
                <span className="text-[11.5px] text-muted">دقيقة</span>
              </span>
            </li>
          )}
          {KEYS.map((k) =>
            row(PRAYER_LABELS[k], notif.prayers[k], (v) =>
              setNotif({ prayers: { ...notif.prayers, [k]: v } }),
            ),
          )}
        </ul>
        <PrePrayerFastingSection />
        {status === 'denied' && (
          <p className="text-[12px] text-danger">الإذن مرفوض. فعّل الإشعارات للتطبيق من إعدادات الموبايل.</p>
        )}
        {native && notif.enabled && exact === 'denied' && (
          <div className="space-y-1.5 rounded-[12px] bg-gold/10 p-2.5">
            <p className="text-[12px] leading-relaxed text-muted">
              المنبّهات الدقيقة مش مسموحة، فالأذان ممكن يتأخر دقايق. الإشعارات متجدولة بدون دقة لحد ما تسمح.
            </p>
            <button
              type="button"
              onClick={() => void openExactAlarmSettings()}
              className="w-full rounded-[12px] border border-accent px-3 py-2 text-[12.5px] text-accent"
            >
              افتح إعدادات «المنبّهات والتذكيرات»
            </button>
          </div>
        )}
        {native && notif.enabled && exact === 'unknown' && (
          <p className="text-[11px] text-muted">مش قادر أتأكد من حالة المنبّهات الدقيقة على الجهاز ده.</p>
        )}
        {native && notif.enabled && (
          <div className="space-y-1 text-[11.5px] leading-relaxed text-muted">
            {sync.count > 0 ? (
              <p>
                متجدول {sync.count} إشعار، يكفي حوالي {coverage} يوم. افتح التطبيق مرة كل أسبوعين على الأقل
                عشان يتجدد الجدول.
              </p>
            ) : (
              <p>لسه ما اتجدولش أي إشعار.</p>
            )}
            {sync.count > 0 && coverage < 5 && (
              <p className="text-danger">الجدول قرّب يخلص. افتح التطبيق دلوقتي عشان يتجدد.</p>
            )}
            {sync.lastSyncError && (
              <p className="text-danger">آخر تحديث للجدول فشل. الجدول القديم لسه شغال. جرّب تفتح التطبيق تاني.</p>
            )}
          </div>
        )}
        {native && notif.enabled && (
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => void runTest()}
              className="w-full rounded-[12px] border border-line px-3 py-2 text-[12.5px]"
            >
              جرّب إشعار الآن (بعد ١٥ ثانية)
            </button>
            {testMsg && <p className="text-[11.5px] text-muted">{testMsg}</p>}
          </div>
        )}
        {native && <PrayerWidgetCard />}
        {native && (
          <div className="space-y-1 text-[11px] leading-relaxed text-muted">
            <p>لو الإشعارات ما وصلتش على موبايل شاومي (Redmi) جرّب الخطوات دي (الأسماء ممكن تختلف حسب إصدار MIUI/HyperOS):</p>
            <ol className="list-decimal space-y-0.5 pe-4 ps-1">
              <li>الإعدادات &gt; التطبيقات &gt; إدارة التطبيقات &gt; نور &gt; التشغيل التلقائي (Autostart): شغّله.</li>
              <li>نفس الصفحة &gt; توفير البطارية: «بدون قيود».</li>
              <li>الإشعارات &gt; نور: خلّي الأذان بأهمية عالية والصوت شغال.</li>
              <li>من شاشة التطبيقات الأخيرة: اقفل التطبيق (قفل) عشان ما يتشطبش.</li>
            </ol>
            <p>استخدم زر الاختبار بعد كل خطوة. ده مش ضمان إن الأذان هيشتغل، لازم تجربه بنفسك.</p>
          </div>
        )}
      </Card>
    </div>
  );
}

export { resync };
