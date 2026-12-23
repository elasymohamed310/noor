import { useState } from 'react';
import { useSettings } from '../../app/store';
import { toArabicDigits } from '../../lib/format';
import {
  ANCHOR_LABELS,
  ANCHOR_OPTIONS,
  DHIKR_REMINDER_ORDER,
  DHIKR_REMINDERS,
  describeReminder,
  normaliseDhikrReminders,
  type DhikrAnchor,
  type DhikrReminder,
  type DhikrReminderId,
} from '../../lib/dhikrReminders';
import { resync } from '../../lib/resync';
import { pushPrayerWidget, widgetSupported } from '../../lib/prayerWidget';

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
 * One row per dhikr section: its own switch, its own time. Everything is
 * persisted in the store and re-planned on the device, so it works with no
 * network at all.
 */
export function DhikrRemindersSection() {
  const notif = useSettings((s) => s.notif);
  const setNotif = useSettings((s) => s.setNotif);
  const reminders = normaliseDhikrReminders(notif.dhikrReminders);

  const update = (id: DhikrReminderId, patch: Partial<DhikrReminder>) => {
    setNotif({ dhikrReminders: { ...reminders, [id]: { ...reminders[id], ...patch } } });
    void resync().catch(() => undefined);
  };

  return (
    <ul className="divide-y divide-line rounded-[12px] border border-line">
      {DHIKR_REMINDER_ORDER.map((id) => {
        const meta = DHIKR_REMINDERS[id];
        const reminder = reminders[id];
        return (
          <li key={id} className="px-3 py-2">
            <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3">
              <span className="flex flex-col">
                <span className="text-[13px]">{meta.short}</span>
                <span className="text-[11px] text-muted">{describeReminder(reminder, toArabicDigits)}</span>
              </span>
              <Switch
                on={reminder.enabled}
                label={meta.short}
                onChange={(enabled) => update(id, { enabled })}
              />
            </label>
            {reminder.enabled && (
              <div className="flex flex-wrap items-center gap-2 pb-1 ps-0">
                <select
                  aria-label={`وقت تذكير ${meta.short}`}
                  value={reminder.anchor}
                  onChange={(e) => update(id, { anchor: e.target.value as DhikrAnchor })}
                  className="min-h-[40px] rounded-[10px] border border-line bg-bg px-2 text-[12.5px]"
                >
                  {ANCHOR_OPTIONS.map((anchor) => (
                    <option key={anchor} value={anchor}>
                      {anchor === 'clock' ? 'وقت ثابت' : ANCHOR_LABELS[anchor]}
                    </option>
                  ))}
                </select>
                {reminder.anchor === 'clock' ? (
                  <input
                    type="time"
                    aria-label={`ساعة تذكير ${meta.short}`}
                    value={reminder.time}
                    onChange={(e) => update(id, { time: e.target.value })}
                    className="min-h-[40px] rounded-[10px] border border-line bg-bg px-2 py-1.5 text-[12.5px]"
                  />
                ) : (
                  <label className="flex items-center gap-1.5 text-[11.5px] text-muted">
                    {reminder.offset < 0 ? 'قبل' : 'بعد'} بـ
                    <input
                      type="number"
                      min={0}
                      max={180}
                      step={5}
                      aria-label={`دقايق تذكير ${meta.short}`}
                      value={Math.abs(reminder.offset)}
                      onChange={(e) => {
                        const value = Math.abs(Math.round(Number(e.target.value) || 0));
                        update(id, { offset: reminder.offset < 0 ? -value : value });
                      }}
                      className="num w-16 rounded-[10px] border border-line bg-bg px-2 py-1 text-center"
                    />
                    دقيقة
                  </label>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** The home-screen widget card: what it shows and a way to refresh it by hand. */
export function PrayerWidgetCard() {
  const city = useSettings((s) => s.city);
  const method = useSettings((s) => s.method);
  const madhab = useSettings((s) => s.madhab);
  const adjustments = useSettings((s) => s.adjustments);
  const [note, setNote] = useState('');

  const refresh = async () => {
    const result = await pushPrayerWidget(city, { method, madhab, adjustments });
    setNote(
      result === 'updated'
        ? 'اتحدّث الويدجت بالصلوات الجاية'
        : result === 'unsupported'
          ? 'الويدجت بيشتغل في تطبيق الأندرويد بس.'
          : 'مش قادر أحدّث الويدجت.',
    );
  };

  return (
    <div className="space-y-2 rounded-[12px] border border-line p-3">
      <p className="text-[13px] font-semibold">ويدجت الصلاة على الشاشة الرئيسية</p>
      <p className="text-[11.5px] leading-relaxed text-muted">
        الصلاة الجاية ووقتها والعدّ التنازلي، من غير إنترنت. ضيفه من شاشة الموبايل: دوس مطوّل على
        الشاشة ← الودجات ← نور.
      </p>
      <button
        type="button"
        onClick={() => void refresh()}
        className="w-full rounded-[12px] border border-line px-3 py-2 text-[12.5px]"
      >
        {widgetSupported() ? 'حدّث الويدجت دلوقتي' : 'الويدجت في تطبيق الأندرويد فقط'}
      </button>
      {note && <p className="text-[11.5px] text-muted">{note}</p>}
    </div>
  );
}
