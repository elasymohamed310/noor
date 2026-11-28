import { Link } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon';
import { toArabicDigits } from '../../lib/format';
import { todayKey, useSettings } from '../../app/store';
import { TOTAL_PAGES } from '../../lib/pages';

const PLANS = [7, 15, 30, 60];

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86400000);
}

export function streak(log: Record<string, number>, today = todayKey()): number {
  let count = 0;
  const d = new Date(today + 'T00:00:00Z');
  // today without reading yet does not break the streak
  if (!(log[today] > 0)) d.setUTCDate(d.getUTCDate() - 1);
  for (;;) {
    const key = d.toISOString().slice(0, 10);
    if (!(log[key] > 0)) break;
    count++;
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return count;
}

export function KhatmaPage() {
  const khatma = useSettings((s) => s.khatma);
  const mushafPage = useSettings((s) => s.mushafPage);
  const startKhatma = useSettings((s) => s.startKhatma);
  const setKhatmaDays = useSettings((s) => s.setKhatmaDays);
  const finishKhatma = useSettings((s) => s.finishKhatma);
  const stopKhatma = useSettings((s) => s.stopKhatma);

  if (!khatma) {
    return (
      <div className="fade-up space-y-4">
        <h1 className="text-[17px] font-bold">الختمة والورد</h1>
        <p className="text-[13px] text-muted">
          اختار تختم المصحف في كام يوم، وأنا أحسبلك الورد اليومي وأتابع تقدمك صفحة بصفحة.
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          {PLANS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => startKhatma(d)}
              className="rounded-[18px] border border-line bg-card p-4 text-center shadow-[var(--shadow-card)]"
            >
              <span className="block text-[18px] font-bold text-accent">{toArabicDigits(d)} يوم</span>
              <span className="block text-[11.5px] text-muted">
                {toArabicDigits(Math.ceil(TOTAL_PAGES / d))} صفحة في اليوم
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const today = todayKey();
  const perDay = Math.ceil(TOTAL_PAGES / khatma.targetDays);
  const done = khatma.read.length;
  const remaining = TOTAL_PAGES - done;
  const readToday = khatma.log[today] ?? 0;
  const daysLeft = Math.max(1, khatma.targetDays - daysBetween(khatma.startedAt, today));
  const needToday = Math.min(remaining, Math.ceil(remaining / daysLeft));
  const pct = Math.round((done / TOTAL_PAGES) * 100);
  const nextPage = (() => {
    for (let i = 0; i < TOTAL_PAGES; i++) {
      const p = ((mushafPage - 1 + i) % TOTAL_PAGES) + 1;
      if (!khatma.read.includes(p)) return p;
    }
    return 1;
  })();

  return (
    <div className="fade-up space-y-4">
      <h1 className="text-[17px] font-bold">الختمة والورد</h1>

      <div className="rounded-[18px] border border-line bg-card p-4 shadow-[var(--shadow-card)]">
        <div className="flex items-baseline justify-between">
          <span className="text-[13px] text-muted">تقدم الختمة</span>
          <span className="num text-[15px] font-bold text-accent">{toArabicDigits(pct)}٪</span>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-accent-soft">
          <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-[12px] text-muted">
          {toArabicDigits(done)} من {toArabicDigits(TOTAL_PAGES)} صفحة · فاضل {toArabicDigits(remaining)}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2.5 text-center">
        <Stat label="ورد النهارده" value={`${toArabicDigits(readToday)}/${toArabicDigits(needToday)}`} />
        <Stat label="أيام متتالية" value={toArabicDigits(streak(khatma.log))} />
        <Stat label="ختمات خلصت" value={toArabicDigits(khatma.completed)} />
      </div>

      <p className="text-[12px] text-muted">
        الخطة: {toArabicDigits(khatma.targetDays)} يوم ({toArabicDigits(perDay)} صفحة يوميًا). فاضل{' '}
        {toArabicDigits(daysLeft)} يوم.
      </p>

      {remaining === 0 ? (
        <button
          type="button"
          onClick={finishKhatma}
          className="w-full rounded-[14px] bg-accent py-3 text-[14px] text-white"
        >
          ختمت! تقبّل الله. ابدأ ختمة جديدة
        </button>
      ) : (
        <Link
          to={`/mushaf/${nextPage}`}
          className="flex items-center justify-center gap-2 rounded-[14px] bg-accent py-3 text-[14px] text-white"
        >
          <Icon name="book" size={18} />
          كمّل من صفحة {toArabicDigits(nextPage)}
        </Link>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[12px] text-muted">غيّر المدة:</span>
        {PLANS.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setKhatmaDays(d)}
            className={
              'rounded-full border px-3 py-1 text-[12px] ' +
              (d === khatma.targetDays ? 'border-accent bg-accent-soft text-accent' : 'border-line')
            }
          >
            {toArabicDigits(d)}
          </button>
        ))}
        <button type="button" onClick={stopKhatma} className="ms-auto text-[12px] text-danger">
          إلغاء الختمة
        </button>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[16px] border border-line bg-card p-3">
      <span className="num block text-[16px] font-bold text-accent">{value}</span>
      <span className="block text-[10.5px] text-muted">{label}</span>
    </div>
  );
}
