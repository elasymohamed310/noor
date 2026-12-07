import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, SectionTitle } from '../../components/ui/Card';
import { Icon } from '../../components/ui/Icon';
import { toArabicDigits } from '../../lib/format';
import { METHODS, PRAYER_LABELS, PRAYER_ORDER } from '../../lib/prayer';
import { DATA_DEFAULTS, todayKey, useSettings } from '../../app/store';
import { RECITERS } from '../../lib/reciters';
import { NotificationsSection } from './NotificationsSection';
import { CityPicker } from '../location/CityPicker';
import { applyBackup, buildBackup, readBackup } from '../../lib/backup';
import { clearErrors, readErrors } from '../../lib/errorLog';
import type { ThemeMode } from '../../types';

const REPEAT_LABELS: Record<number, string> = {
  1: 'مرة',
  2: 'مرتين',
  3: '٣ مرات',
  5: 'خمس مرات',
};

const THEMES: { id: ThemeMode; label: string }[] = [
  { id: 'light', label: 'فاتح' },
  { id: 'dark', label: 'غامق' },
  { id: 'auto', label: 'تلقائي' },
];

export function SettingsPage() {
  const [errors, setErrors] = useState(() => readErrors());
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


  return (
    <div className="fade-up space-y-3">
      <div>
        <SectionTitle>المدينة</SectionTitle>
        <Card className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[14px] font-semibold">{city.name}</p>
            <p className="num text-[11px] text-muted">
              {toArabicDigits(city.lat.toFixed(3))} · {toArabicDigits(city.lng.toFixed(3))}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="rounded-[12px] border border-line px-3 py-2 text-[12.5px] text-accent"
          >
            تغيير
          </button>
        </Card>
      </div>

      <NotificationsSection />

      <Link
        to="/downloads"
        className="flex items-center justify-between rounded-[18px] border border-line bg-card p-4 text-[13.5px] shadow-[var(--shadow-card)]"
      >
        <span>التحميل للاستماع أوفلاين (الصوت والتفسير)</span>
        <span className="text-accent">‹</span>
      </Link>

      <div>
        <SectionTitle>المواقيت</SectionTitle>
        <Card className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-[12.5px] text-muted">طريقة الحساب</span>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="w-full rounded-[12px] border border-line bg-bg px-3 py-2.5 text-[13.5px]"
            >
              {METHODS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>

          <div>
            <span className="mb-1 block text-[12.5px] text-muted">مذهب وقت العصر</span>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'shafi', label: 'الجمهور (شافعي)' },
                  { id: 'hanafi', label: 'الحنفي' },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setMadhab(option.id)}
                  className={
                    'rounded-[12px] border px-3 py-2 text-[12.5px] ' +
                    (madhab === option.id
                      ? 'border-accent bg-accent-soft font-semibold text-accent'
                      : 'border-line text-muted')
                  }
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[12.5px] text-muted">تعديل يدوي بالدقايق</span>
              <button type="button" onClick={resetAdjustments} className="text-[11.5px] text-accent">
                صفّر الكل
              </button>
            </div>
            <ul className="divide-y divide-line rounded-[12px] border border-line">
              {PRAYER_ORDER.filter((key) => key !== 'sunrise').map((key) => (
                <li key={key} className="flex items-center justify-between px-3 py-1.5">
                  <span className="text-[13px]">{PRAYER_LABELS[key]}</span>
                  <span className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={'أنقص ' + PRAYER_LABELS[key]}
                      onClick={() => setAdjustment(key, Math.max(-30, adjustments[key] - 1))}
                      className="grid h-7 w-7 place-items-center rounded-[9px] border border-line text-[15px] leading-none"
                    >
                      −
                    </button>
                    <span className="num w-8 text-center text-[12.5px]">
                      {toArabicDigits(adjustments[key] > 0 ? `+${adjustments[key]}` : adjustments[key])}
                    </span>
                    <button
                      type="button"
                      aria-label={'زوّد ' + PRAYER_LABELS[key]}
                      onClick={() => setAdjustment(key, Math.min(30, adjustments[key] + 1))}
                      className="grid h-7 w-7 place-items-center rounded-[9px] border border-line text-[15px] leading-none"
                    >
                      +
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      <div>
        <SectionTitle>التاريخ الهجري</SectionTitle>
        <Card className="flex items-center justify-between">
          <div>
            <p className="text-[13px]">تعديل يوم الهجري</p>
            <p className="text-[11px] text-muted">التاريخ على تقويم أم القرى، ودار الإفتاء ممكن تختلف يوم. عدّل هنا لمطابقة إعلانها</p>
          </div>
          <div className="flex items-center gap-2">
            {[-1, 0, 1].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setHijriOffset(value)}
                className={
                  'num grid h-11 w-11 place-items-center rounded-[10px] border text-[12.5px] ' +
                  (hijriOffset === value
                    ? 'border-accent bg-accent-soft font-semibold text-accent'
                    : 'border-line text-muted')
                }
              >
                {value === 0 ? '٠' : toArabicDigits(value > 0 ? `+${value}` : value)}
              </button>
            ))}
          </div>
        </Card>
      </div>

      <div>
        <SectionTitle>الأذكار</SectionTitle>
        <Card className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[13px]">إظهار حكم الحديث جنب الذكر</p>
            <p className="text-[11px] text-muted">
              سطر قصير تحت كل ذكر من الأذكار اللي اتوثقت، ويتفتح على كلام العلماء بمراجعه
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={adhkarRulings}
            aria-label="إظهار حكم الحديث جنب الذكر"
            onClick={() => setAdhkarRulings(!adhkarRulings)}
            className={
              'relative h-7 w-12 shrink-0 rounded-full border transition-colors ' +
              (adhkarRulings ? 'border-accent bg-accent' : 'border-line bg-bg')
            }
          >
            <span
              className={
                'absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full bg-white shadow transition-all ' +
                (adhkarRulings ? 'start-1' : 'end-1')
              }
            />
          </button>
        </Card>
      </div>

      <div>
        <SectionTitle>المظهر</SectionTitle>
        <Card className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTheme(t.id)}
                className={
                  'rounded-[12px] border px-3 py-2 text-[13px] ' +
                  (theme === t.id
                    ? 'border-accent bg-accent-soft font-semibold text-accent'
                    : 'border-line text-muted')
                }
              >
                {t.label}
              </button>
            ))}
          </div>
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
        </Card>
      </div>

            <div>
        <SectionTitle>الاستماع</SectionTitle>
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
                    'flex w-full items-center justify-between rounded-[12px] border px-3 py-2 text-[13px] ' +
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
                    'num flex-1 rounded-[11px] border px-2 py-1.5 text-[12px] ' +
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
      </div>

<div>
        <SectionTitle>النسخ الاحتياطي</SectionTitle>
        <Card className="space-y-2 text-[12.5px] text-muted">
          <p>
            بياناتك كلها على الجهاز بس: الختمة، العلامات، المفضلة، تقدم الأذكار، وموضعك. صدّر نسخة
            قبل ما تغيّر التليفون أو تمسح بيانات المتصفح.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={exportBackup}
              className="flex-1 rounded-[12px] border border-accent px-3 py-3 text-[13px] text-accent"
            >
              صدّر نسخة
            </button>
            <label className="flex-1 cursor-pointer rounded-[12px] border border-line px-3 py-3 text-center text-[13px]">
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
      </div>

      <div>
        <SectionTitle>الخصوصية والاتصال</SectionTitle>
        <Card className="space-y-1.5 text-[12.5px] text-muted">
          <p>مفيش حساب ولا تسجيل، ومفيش تحليلات ولا إعلانات، ومفيش أي حاجة عن استخدامك بتتبعت لحد.</p>
          <p>
            كل حاجة بتتخزن على جهازك: الإعدادات، الختمة، العلامات، المفضلة، وتقدم الأذكار. لو مسحت بيانات
            المتصفح بتروح، و«صدّر نسخة» بيحفظها في ملف.
          </p>
          <p>
            أول ما تفتح التطبيق بيتحمّل من الإنترنت: بيانات القرآن من Quran.com، والتلاوات والأذان من
            everyayah.com. بعد كده بيشتغل أوفلاين.
          </p>
          <p>
            لما تختار مدينتك، النص اللي بتكتبه في البحث (أو إحداثياتك لو اخترت «موقعي») بيتبعت لخدمة
            OpenStreetMap على nominatim.openstreetmap.org عشان ترجع اسم المكان. المواقيت نفسها بتتحسب على
            جهازك.
          </p>
          <details className="mt-1 rounded-[10px] border border-line bg-bg p-2">
            <summary className="cursor-pointer text-[12px]">آخر الأخطاء</summary>
            {errors.length === 0 ? (
              <p className="mt-1.5">مفيش أخطاء مسجلة.</p>
            ) : (
              <>
                <ul className="mt-1.5 space-y-1 text-[11.5px]">
                  {errors.map((e, i) => (
                    <li key={`${e.at}-${i}`} className="break-words">
                      <span dir="ltr" className="text-[10px] text-muted">
                        {e.at.slice(0, 16).replace('T', ' ')}
                      </span>{' '}
                      {e.message}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => {
                    clearErrors();
                    setErrors([]);
                  }}
                  className="mt-2 rounded-[10px] border border-line px-3 py-1.5 text-[12px]"
                >
                  امسح السجل
                </button>
              </>
            )}
          </details>
        </Card>
      </div>

      <div>
        <SectionTitle>عن التطبيق</SectionTitle>
  
      <Card className="space-y-1 text-[12.5px] text-muted">
          <p className="flex items-center gap-1.5">
            <Icon name="clock" size={14} />
            المواقيت بتوقيت جهازك، محسوبة لإحداثيات المدينة المختارة.
          </p>
          <p>
            القرآن بالرسم العثماني، المنتخب والميسر والوسيط. الأذكار وأحكامها من كتاب «الأذكار» للنووي
            (حلية الأبرار)، وما ليس فيه من «عمل اليوم والليلة» للنسائي. الأذان بصوت نصر الدين طوبار.
          </p>
          <p>
            رسم صفحات المصحف على ترتيب مصحف المدينة (QPC2)، والبيانات من Quran.com. الخط: Amiri Quran
            (رخصة SIL OFL 1.1).
          </p>
          <p>الاستخدام شخصي. الحقوق لأصحابها.</p>
        </Card>
      </div>

      {pickerOpen && <CityPicker onClose={() => setPickerOpen(false)} />}
    </div>
  );
}
