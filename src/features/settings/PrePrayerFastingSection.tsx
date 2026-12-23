import { useSettings } from '../../app/store';
import { toArabicDigits } from '../../lib/format';
import {
  PRE_PRAYER_MAX,
  PRE_PRAYER_MIN,
  PRE_PRAYER_PRESETS,
  clampPrePrayerMinutes,
  normalisePrePrayer,
  prePrayerLabel,
  type PrePrayerSetting,
} from '../../lib/prePrayer';
import { WHITE_DAYS, normaliseFasting, type FastingSetting } from '../../lib/fasting';
import { resync } from '../../lib/resync';

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <span className="relative inline-flex h-6 w-11 shrink-0 items-center">
      <input
        type="checkbox"
        aria-label={label}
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
  );
}

/**
 * Two reminders that sit next to the prayers: one a few minutes before each
 * prayer, and one on the fasting days.
 *
 * Both are off until the user turns them on, and everything they set is planned
 * on the phone itself — no network at planning or at fire time.
 */
export function PrePrayerFastingSection() {
  const notif = useSettings((s) => s.notif);
  const setNotif = useSettings((s) => s.setNotif);
  const prePrayer = normalisePrePrayer(notif.prePrayer);
  const fasting = normaliseFasting(notif.fasting);

  const savePrePrayer = (patch: Partial<PrePrayerSetting>) => {
    setNotif({ prePrayer: { ...prePrayer, ...patch } });
    void resync().catch(() => undefined);
  };

  const saveFasting = (patch: Partial<FastingSetting>) => {
    setNotif({ fasting: { ...fasting, ...patch } });
    void resync().catch(() => undefined);
  };

  const presetValue = PRE_PRAYER_PRESETS.includes(prePrayer.minutes) ? String(prePrayer.minutes) : 'custom';
  const whiteDaysLabel = WHITE_DAYS.map((day) => toArabicDigits(day)).join(' و');

  return (
    <div className="space-y-2">
      <ul className="divide-y divide-line rounded-[12px] border border-line">
        <li className="px-3 py-2">
          <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3">
            <span className="flex flex-col">
              <span className="text-[13px]">تذكير قبل الصلاة</span>
              <span className="text-[11px] text-muted">
                {prePrayer.enabled ? prePrayerLabel(prePrayer.minutes, 'all', toArabicDigits) : 'مقفول'}
              </span>
            </span>
            <Switch
              on={prePrayer.enabled}
              label="تذكير قبل الصلاة"
              onChange={(enabled) => savePrePrayer({ enabled })}
            />
          </label>
          {prePrayer.enabled && (
            <div className="flex flex-wrap items-center gap-2 pb-1">
              <select
                aria-label="وقت التذكير قبل الصلاة"
                value={presetValue}
                onChange={(e) => {
                  const value = e.target.value;
                  savePrePrayer({ minutes: value === 'custom' ? prePrayer.minutes : Number(value) });
                }}
                className="min-h-[40px] rounded-[10px] border border-line bg-bg px-2 text-[12.5px]"
              >
                {PRE_PRAYER_PRESETS.map((minutes) => (
                  <option key={minutes} value={minutes}>
                    قبل {toArabicDigits(minutes)} دقايق
                  </option>
                ))}
                <option value="custom">مخصص</option>
              </select>
              {presetValue === 'custom' && (
                <label className="flex items-center gap-1.5 text-[11.5px] text-muted">
                  قبل بـ
                  <input
                    type="number"
                    min={PRE_PRAYER_MIN}
                    max={PRE_PRAYER_MAX}
                    step={1}
                    aria-label="دقايق التذكير قبل الصلاة"
                    value={prePrayer.minutes}
                    onChange={(e) => savePrePrayer({ minutes: clampPrePrayerMinutes(Number(e.target.value)) })}
                    className="num w-16 rounded-[10px] border border-line bg-bg px-2 py-1 text-center"
                  />
                  دقيقة
                </label>
              )}
              <p className="w-full text-[11px] leading-relaxed text-muted">
                بيشتغل مع الصلوات المفعّلة بس، بصوت التنبيه العادي من غير أذان.
              </p>
            </div>
          )}
        </li>
      </ul>

      <p className="text-[12px] text-muted">تذكير الصيام:</p>
      <ul className="divide-y divide-line rounded-[12px] border border-line">
        <li className="px-3 py-2">
          <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3">
            <span className="flex flex-col">
              <span className="text-[13px]">الأيام البيض</span>
              <span className="text-[11px] text-muted">
                {whiteDaysLabel} من كل شهر هجري
              </span>
            </span>
            <Switch
              on={fasting.whiteDays}
              label="تذكير صيام الأيام البيض"
              onChange={(whiteDays) => saveFasting({ whiteDays })}
            />
          </label>
        </li>
        <li className="px-3 py-2">
          <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3">
            <span className="flex flex-col">
              <span className="text-[13px]">الاثنين والخميس</span>
              <span className="text-[11px] text-muted">صيام تطوّع</span>
            </span>
            <Switch
              on={fasting.weekdays}
              label="تذكير صيام الاثنين والخميس"
              onChange={(weekdays) => saveFasting({ weekdays })}
            />
          </label>
        </li>
        {(fasting.whiteDays || fasting.weekdays) && (
          <li className="flex min-h-[44px] flex-wrap items-center justify-between gap-2 px-3 py-2">
            <span className="text-[13px]">وقت التذكير</span>
            <span className="flex items-center gap-2">
              <select
                aria-label="وقت تذكير الصيام"
                value={fasting.anchor}
                onChange={(e) => saveFasting({ anchor: e.target.value as FastingSetting['anchor'] })}
                className="min-h-[40px] rounded-[10px] border border-line bg-bg px-2 text-[12.5px]"
              >
                <option value="fajr">بعد الفجر</option>
                <option value="clock">وقت ثابت</option>
              </select>
              {fasting.anchor === 'clock' ? (
                <input
                  type="time"
                  aria-label="ساعة تذكير الصيام"
                  value={fasting.time}
                  onChange={(e) => saveFasting({ time: e.target.value })}
                  className="min-h-[40px] rounded-[10px] border border-line bg-bg px-2 py-1.5 text-[12.5px]"
                />
              ) : (
                <label className="flex items-center gap-1.5 text-[11.5px] text-muted">
                  بـ
                  <input
                    type="number"
                    min={0}
                    max={180}
                    step={5}
                    aria-label="دقايق تذكير الصيام بعد الفجر"
                    value={fasting.offset}
                    onChange={(e) => saveFasting({ offset: Math.max(0, Math.round(Number(e.target.value) || 0)) })}
                    className="num w-16 rounded-[10px] border border-line bg-bg px-2 py-1 text-center"
                  />
                  دقيقة
                </label>
              )}
            </span>
            <p className="w-full text-[11px] leading-relaxed text-muted">
              الأيام بالهجري حسب تعديل التاريخ في إعدادات المواقيت. لو الاثنين جه في الأيام البيض بيوصل
              تذكير واحد بس.
            </p>
          </li>
        )}
      </ul>
    </div>
  );
}
