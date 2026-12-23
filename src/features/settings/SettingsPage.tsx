import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../../components/ui/Card';
import { ChoiceGroup, FieldLabel, Stepper, Switch } from '../../components/ui/Choice';
import { toArabicDigits } from '../../lib/format';
import { METHODS, PRAYER_LABELS, PRAYER_ORDER } from '../../lib/prayer';
import { APP_VERSION } from '../../lib/appInfo';
import { DATA_DEFAULTS, todayKey, useSettings } from '../../app/store';
import { RECITERS } from '../../lib/reciters';
import { NotificationsSection } from './NotificationsSection';
import { SettingsSection } from './SettingsSection';
import { CityPicker } from '../location/CityPicker';
import { applyBackup, buildBackup, readBackup } from '../../lib/backup';
import { PrivacySection } from './PrivacySection';
import type { ThemeMode } from '../../types';

const MADHAB_OPTIONS: { id: 'shafi' | 'hanafi'; label: string }[] = [
  { id: 'shafi', label: 'الجمهور (شافعي)' },
  { id: 'hanafi', label: 'الحنفي' },
];

const HIJRI_OPTIONS: { id: number; label: string }[] = [
  { id: -1, label: '−١ يوم' },
  { id: 0, label: 'مطابق' },
  { id: 1, label: '+١ يوم' },
];

const REPEAT_LABELS: Record<number, string> = {
  1: 'مرة',
  2: 'مرتين',
  3: '٣ مرات',
  5: '٥ مرات',
};

const THEMES: { id: ThemeMode; label: string }[] = [
  { id: 'light', label: 'فاتح' },
  { id: 'dark', label: 'غامق' },
  { id: 'auto', label: 'تلقائي' },
];

/**
 * The app's own settings, grouped the way a person looks for them: the adhan
 * and its reminders, the prayer times and how they are calculated, how the app
 * looks and reads, the data that lives on the device, and what the app is.
 *
 * Every control that was on this screen before is still here; none of them
 * changed behaviour or default.
 */
export function SettingsPage() {
  const {
    theme,
    city,
    fontPx,
    method,
    madhab,
    hijriOffset,
    adjustments,
    setTheme,
    setFontPx,
    setMethod,
    setMadhab,
    setHijriOffset,
    setAdjustment,
    resetAdjustments,
    reciter,
    repeat,
    setReciter,
    setRepeat,
    adhkarRulings,
    setAdhkarRulings,
    notif,
  } = useSettings();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [backupNote, setBackupNote] = useState('');

  const exportBackup = () => {
    const live = useSettings.getState() as unknown as Record<string, unknown>;
    const data: Record<string, unknown> = {};
    for (const key of Object.keys(DATA_DEFAULTS)) data[key] = live[key];
    const text = buildBackup(data);
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `noor-backup-${todayKey()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setBackupNote('اتصدّرت نسخة، احفظ الملف في مكان آمن');
  };

  const importBackup = async (file: File) => {
    const read = readBackup(await file.text());
    if (!read.ok) {
      setBackupNote(`مش عارف أقرا الملف: ${read.error}`);
      return;
    }
    const live = useSettings.getState() as unknown as Record<string, unknown>;
    const current: Record<string, unknown> = {};
    for (const key of Object.keys(DATA_DEFAULTS)) current[key] = live[key];
    // Anything the file has wins; anything it does not mention keeps its value.
    useSettings.getState().restore(applyBackup(read, current));
    setBackupNote('تم استرجاع النسخة');
  };

  const themeLabel = THEMES.find((t) => t.id === theme)?.label ?? 'تلقائي';
  const methodLabel = METHODS.find((m) => m.id === method)?.name ?? METHODS[0].name;

  return (
    <div className="fade-up space-y-2.5">
      <SettingsSection
        title="الأذان والإشعارات"
        summary={`${notif.enabled ? 'الإشعارات شغالة' : 'الإشعارات مقفولة'} · ${
          notif.adhanSound ? 'أذان طوبار' : 'تنبيه قصير'
        }`}
        defaultOpen
      >
        <NotificationsSection bare />
      </SettingsSection>

      <SettingsSection title="المواقيت والحساب" summary={`${city.name} · ${methodLabel}`}>
        <Card className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[13px] font-semibold">المدينة</p>
              <p className="text-[14px] font-semibold">{city.name}</p>
              <p className="num text-[11px] text-muted">
                {toArabicDigits(city.lat.toFixed(3))} · {toArabicDigits(city.lng.toFixed(3))}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="min-h-[44px] rounded-[12px] border border-line px-3 py-2 text-[12.5px] text-accent"
            >
              تغيير المدينة
            </button>
          </div>

          <label className="block">
            <FieldLabel>طريقة الحساب</FieldLabel>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="min-h-[44px] w-full rounded-[var(--radius-md)] border border-line bg-bg px-3 py-2.5 text-[13.5px]"
            >
              {METHODS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>

          <ChoiceGroup
            label="مذهب وقت العصر"
            columns={2}
            value={madhab}
            options={MADHAB_OPTIONS}
            onChange={setMadhab}
          />

          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[12.5px] text-muted">تعديل يدوي بالدقايق</span>
              <button
                type="button"
                onClick={resetAdjustments}
                className="inline-flex min-h-[44px] items-center px-1 text-[11.5px] text-accent"
              >
                صفّر الكل
              </button>
            </div>
            <ul className="divide-y divide-line rounded-[12px] border border-line">
              {PRAYER_ORDER.filter((key) => key !== 'sunrise').map((key) => (
                <li key={key} className="flex min-h-[52px] items-center justify-between px-3 py-1">
                  <span className="text-[13px]">{PRAYER_LABELS[key]}</span>
                  <Stepper
                    label={PRAYER_LABELS[key]}
                    value={adjustments[key]}
                    min={-30}
                    max={30}
                    unit=" د"
                    zeroLabel="مضبوط"
                    onChange={(value) => setAdjustment(key, value)}
                  />
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-[13px]">تعديل يوم الهجري</p>
            <p className="mb-2 text-[11px] text-muted">
              التاريخ على تقويم أم القرى، ودار الإفتاء ممكن تختلف يوم. عدّل هنا لمطابقة إعلانها
            </p>
            <ChoiceGroup columns={3} value={hijriOffset} options={HIJRI_OPTIONS} onChange={setHijriOffset} />
          </div>
        </Card>
      </SettingsSection>

      <SettingsSection title="المظهر والقراءة" summary={`${themeLabel} · خط المصحف ${toArabicDigits(fontPx)}`}>
        <Card className="space-y-3">
          <ChoiceGroup columns={3} value={theme} options={THEMES} onChange={setTheme} />
          <div>
            <div className="mb-1 flex items-center justify-between text-[13px]">
              <span>حجم خط المصحف</span>
              <span className="num text-muted">{toArabicDigits(fontPx)}</span>
            </div>
            <input
              type="range"
              min={20}
              max={44}
              step={1}
              value={fontPx}
              onChange={(e) => setFontPx(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
            <div>
              <p className="text-[13px]">إظهار حكم الحديث جنب الذكر</p>
              <p className="text-[11px] text-muted">
                سطر قصير تحت كل ذكر من الأذكار اللي اتوثقت، ويتفتح على كلام العلماء بمراجعه
              </p>
            </div>
            <Switch
              checked={adhkarRulings}
              onChange={setAdhkarRulings}
              label="إظهار حكم الحديث جنب الذكر"
            />
          </div>
        </Card>

        <Card className="space-y-3">
          <div>
            <span className="mb-1 block text-[12.5px] text-muted">القارئ</span>
            <div className="space-y-1.5">
              {RECITERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setReciter(item.id)}
                  className={
                    'flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[12px] border px-3 py-2 text-[13px] ' +
                    (reciter === item.id
                      ? 'border-accent bg-accent-soft font-semibold text-accent'
                      : 'border-line text-ink')
                  }
                >
                  <span>{item.name}</span>
                  <span className="text-[11px] text-muted">{item.note}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-1 block text-[12.5px] text-muted">تكرار الآية</span>
            <div className="flex gap-2">
              {[1, 2, 3, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRepeat(value)}
                  className={
                    'num min-h-[44px] flex-1 whitespace-nowrap rounded-[11px] border px-1.5 py-2 text-[12px] ' +
                    (repeat === value
                      ? 'border-accent bg-accent-soft font-semibold text-accent'
                      : 'border-line text-muted')
                  }
                >
                  {REPEAT_LABELS[value]}
                </button>
              ))}
            </div>
          </div>

          <p className="text-[11px] leading-relaxed text-muted">
            الصوت بيتحمّل من الإنترنت وقت التشغيل، ولو حمّلت سورة بتبقى متاحة أوفلاين.
          </p>
        </Card>
      </SettingsSection>

      <SettingsSection title="البيانات" summary="نسخة احتياطية · تحميل أوفلاين">
        <Card className="space-y-2 text-[12.5px] text-muted">
          <p>
            بياناتك كلها على الجهاز بس: الختمة، العلامات، المفضلة، تقدم الأذكار، متتبع الصلوات، وموضعك.
            صدّر نسخة قبل ما تغيّر التليفون أو تمسح بيانات المتصفح.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={exportBackup}
              className="min-h-[44px] flex-1 rounded-[12px] bg-accent px-3 py-3 text-[13px] font-semibold text-white"
            >
              صدّر نسخة
            </button>
            <label className="flex min-h-[44px] flex-1 cursor-pointer items-center justify-center rounded-[12px] border border-line bg-bg px-3 py-3 text-center text-[13px]">
              استورد نسخة
              <input
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) void importBackup(file);
                }}
              />
            </label>
          </div>
          {backupNote && <p className="text-[11.5px] text-accent">{backupNote}</p>}
        </Card>

        <Link
          to="/downloads"
          className="flex items-center justify-between rounded-[16px] border border-line bg-card p-4 text-[13.5px] shadow-[var(--shadow-card)]"
        >
          <span>التحميل للاستماع أوفلاين (الصوت والتفسير)</span>
          <span className="text-accent">‹</span>
        </Link>
      </SettingsSection>

      <SettingsSection title="عن التطبيق" summary={`الإصدار ${toArabicDigits(APP_VERSION)}`}>
        <PrivacySection bare />
        <Card className="divide-y divide-line p-0 text-[12.5px] text-muted">
          {(
            [
              ['الإصدار', `${APP_VERSION} — تطبيق شخصي، بدون حساب أو سيرفر`],
              ['المواقيت', 'بتوقيت جهازك، محسوبة لإحداثيات المدينة المختارة.'],
              ['القرآن', 'بالرسم العثماني، المنتخب والميسر والوسيط.'],
              [
                'الأذكار',
                'وأحكامها من كتاب «الأذكار» للنووي (حلية الأبرار)، وما ليس فيه من «عمل اليوم والليلة» للنسائي، وأذكار الصلاة من الصحيحين والسنن.',
              ],
              ['الأحاديث', 'من صحيح البخاري وصحيح مسلم، بالرقم في كل كتاب.'],
              ['الأذان', 'بصوت نصر الدين طوبار.'],
              [
                'رسم المصحف',
                'على ترتيب مصحف المدينة (QPC2)، والبيانات من Quran.com. الخط: Amiri Quran (رخصة SIL OFL 1.1).',
              ],
              [
                'المدن',
                'قائمة المدن وإحداثياتها من GeoNames (رخصة CC BY 4.0)، والأسماء العربية مراجَعة واحدة واحدة، والمواقيت بتتحسب على جهازك.',
              ],
              ['الحقوق', 'الاستخدام شخصي. الحقوق لأصحابها.'],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="flex gap-3 px-4 py-3">
              <span className="w-[74px] shrink-0 text-[12px] font-semibold text-ink">{label}</span>
              <span className="leading-relaxed">{value}</span>
            </div>
          ))}
        </Card>
      </SettingsSection>

      {pickerOpen && <CityPicker onClose={() => setPickerOpen(false)} />}
    </div>
  );
}
