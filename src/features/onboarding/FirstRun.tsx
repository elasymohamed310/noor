import { useState } from 'react';
import { Icon } from '../../components/ui/Icon';
import { useSettings } from '../../app/store';
import { METHODS } from '../../lib/prayer';
import { ensurePermission, sendTestNotification } from '../../lib/notifications';
import { FIRST_RUN_STEPS, STEP_TITLES, nextStep, stepNumber, type FirstRunStep } from '../../lib/onboarding';
import { CityPicker } from '../location/CityPicker';

/**
 * Three optional steps, no welcome carousel: the user can pick a city, see which
 * calculation the times use, and turn on prayer notifications. Every step can be
 * skipped, and nothing here gates the Quran or the adhkar.
 */
export function FirstRun() {
  const city = useSettings((s) => s.city);
  const method = useSettings((s) => s.method);
  const notif = useSettings((s) => s.notif);
  const setOnboarded = useSettings((s) => s.setOnboarded);
  const [step, setStep] = useState<FirstRunStep>('city');
  const [picker, setPicker] = useState(false);
  const [notifMsg, setNotifMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const finish = () => setOnboarded(true);
  const goNext = () => {
    const n = nextStep(step);
    if (n === 'done') finish();
    else setStep(n);
  };

  const methodName = METHODS.find((m) => m.id === method)?.name ?? METHODS[0].name;

  const enableNotif = async () => {
    setBusy(true);
    setNotifMsg('');
    try {
      const res = await ensurePermission();
      if (res === 'unsupported') {
        setNotifMsg('المتصفح ده مش بيدعم إشعارات النظام. على أندرويد بيشتغل.');
      } else if (res === 'denied') {
        setNotifMsg('الإذن ما اتفتحش. تقدر تشغّلها من الإعدادات وقت ما تحب.');
      } else {
        const test = await sendTestNotification(notif);
        setNotifMsg(
          test.ok
            ? 'تمام، هتوصلك تجربة بعد ١٥ ثانية. لو ما وصلتش، شوف خطوات شاومي في الإعدادات.'
            : 'الإذن اتفتح بس التجربة ما اتبعتتش. جرّب تاني من الإعدادات.',
        );
      }
    } catch {
      setNotifMsg('حصلت مشكلة. تقدر تجرب تاني من الإعدادات.');
    }
    setBusy(false);
  };

  return (
    <div className="safe-p mx-auto flex min-h-dvh w-full max-w-[560px] flex-col px-4 py-5">
      <div className="flex items-center justify-between">
        <p className="text-[11.5px] text-muted">
          خطوة {toArabicDigits(stepNumber(step))} من {toArabicDigits(FIRST_RUN_STEPS.length)}
        </p>
        <button
          type="button"
          onClick={finish}
          className="inline-flex min-h-[44px] items-center px-1 text-[12px] text-muted"
        >
          تخطي الآن
        </button>
      </div>

      <h1 className="mt-1 text-[19px] font-bold">{STEP_TITLES[step]}</h1>

      {step === 'city' && (
        <div className="mt-3 space-y-3">
          <p className="text-[13px] leading-relaxed text-muted">
            المواقيت بتتحسب من إحداثيات المدينة على جهازك، مفيش نت مطلوب للحساب.
          </p>
          <button
            type="button"
            onClick={() => setPicker(true)}
            className="flex min-h-[56px] w-full items-center gap-2.5 rounded-[var(--radius-lg)] border border-line bg-card px-4 text-start shadow-[var(--shadow-1)]"
          >
            <Icon name="pin" size={18} className="shrink-0 text-accent" />
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-semibold">{city.name}</span>
              <span className="num block text-[11px] text-muted">
                {toArabicDigits(city.lat.toFixed(2))} · {toArabicDigits(city.lng.toFixed(2))}
              </span>
            </span>
            <span className="text-[12px] text-accent">غيّر المدينة</span>
          </button>
          <p className="text-[11.5px] text-muted">
            مش عارف إحداثياتك؟ دوس «غيّر المدينة» واختار من القايمة أو استخدم موقعك.
          </p>
        </div>
      )}

      {step === 'method' && (
        <div className="mt-3 space-y-3">
          <p className="text-[13px] leading-relaxed text-muted">
            المواقيت اللي هتشوفها محسوبة بـ«{methodName}»، وهي الطريقة المعتمدة في مصر.
          </p>
          <div className="rounded-[var(--radius-lg)] border border-line bg-card p-3.5 text-[12.5px] leading-relaxed text-muted shadow-[var(--shadow-1)]">
            تقدر تغيّرها في أي وقت من الإعدادات، ومعاها تعديل دقايق لكل صلاة لو مواقيت مسجدك بتختلف.
          </div>
        </div>
      )}

      {step === 'notif' && (
        <div className="mt-3 space-y-3">
          <p className="text-[13px] leading-relaxed text-muted">
            لو شغّلت التنبيهات، هيوصلك تنبيه عند دخول وقت كل صلاة (بصوت أذان طوبار لو حبيت)، وتذكير
            بأذكار الصباح والمساء. الإذن بيتطلب بس لما تدوس الزرار، ومش بيتفتح إعداد المنبهات الدقيقة
            لوحده.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void enableNotif()}
            className="min-h-[48px] w-full rounded-[var(--radius-md)] bg-accent px-4 text-[13.5px] font-semibold text-white disabled:opacity-60"
          >
            {busy ? 'بنجهّز…' : 'شغّل التنبيهات وجرّبها'}
          </button>
          {notifMsg && <p className="text-[12px] text-muted">{notifMsg}</p>}
          <p className="text-[11.5px] text-muted">
            مش دلوقتي؟ عادي — القرآن والأذكار شغالين من غير أي إذن.
          </p>
        </div>
      )}

      <div className="mt-auto space-y-2 pt-5">
        <button
          type="button"
          onClick={goNext}
          className="min-h-[50px] w-full rounded-[var(--radius-md)] bg-accent px-4 text-[14px] font-semibold text-white active:opacity-90"
        >
          {nextStep(step) === 'done' ? 'ابدأ' : 'التالي'}
        </button>
        <button
          type="button"
          onClick={finish}
          className="min-h-[44px] w-full rounded-[var(--radius-md)] border border-line px-4 text-[12.5px] text-muted"
        >
          تعديل لاحقًا
        </button>
      </div>

      {picker && <CityPicker onClose={() => setPicker(false)} />}
    </div>
  );
}

function toArabicDigits(value: number | string): string {
  const map = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(value).replace(/[0-9]/g, (d) => map[Number(d)]);
}
