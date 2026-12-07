import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../../components/ui/Card';
import { Icon } from '../../components/ui/Icon';
import { toArabicDigits } from '../../lib/format';
import { useSettings } from '../../app/store';

const TARGETS = [33, 99, 100, 1000];

export function TasbihPage() {
  const tasbih = useSettings((s) => s.tasbih);
  const countTasbih = useSettings((s) => s.countTasbih);
  const resetTasbih = useSettings((s) => s.resetTasbih);
  const setTasbihTarget = useSettings((s) => s.setTasbihTarget);

  const rounds = useMemo(() => Math.floor(tasbih.count / tasbih.target), [tasbih.count, tasbih.target]);
  const progress = useMemo(
    () => Math.min(1, (tasbih.count % tasbih.target) / tasbih.target || (tasbih.count > 0 ? 1 : 0)),
    [tasbih.count, tasbih.target],
  );

  const tap = () => {
    countTasbih();
    if (navigator.vibrate && (tasbih.count + 1) % tasbih.target === 0) navigator.vibrate(30);
  };

  return (
    <div className="fade-up space-y-3">
      <div className="flex items-center gap-2">
        <Link
          to="/"
          aria-label="رجوع"
          className="grid h-11 w-11 place-items-center rounded-[12px] border border-line bg-card"
        >
          <Icon name="back" size={18} />
        </Link>
        <div>
          <h1 className="text-[16.5px] font-bold">السبحة</h1>
          <p className="text-[11px] text-muted">إجمالي النهارده {toArabicDigits(tasbih.total)}</p>
        </div>
      </div>

      <Card className="text-center">
        <div className="relative mx-auto grid h-60 w-60 place-items-center">
          <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full -rotate-90">
            <circle cx="60" cy="60" r="54" fill="none" stroke="var(--line)" strokeWidth="6" />
            <circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={`${progress * 339} 339`}
            />
          </svg>
          <button
            type="button"
            onClick={tap}
            className="grid h-44 w-44 place-items-center rounded-full bg-accent-soft active:scale-[0.98]"
          >
            <span>
              <span className="num block text-[42px] font-bold text-accent">
                {toArabicDigits(tasbih.count)}
              </span>
              <span className="block text-[11.5px] text-muted">من {toArabicDigits(tasbih.target)}</span>
            </span>
          </button>
        </div>

        <p className="mt-2 text-[12px] text-muted">
          خلّصت {toArabicDigits(rounds)} دورة · دوس في أي مكان في الدايرة
        </p>

        <div className="mt-3 flex items-center justify-center gap-2">
          {TARGETS.map((target) => (
            <button
              key={target}
              type="button"
              onClick={() => setTasbihTarget(target)}
              className={
                'num rounded-[11px] border px-3 py-1.5 text-[12.5px] ' +
                (tasbih.target === target
                  ? 'border-accent bg-accent-soft font-semibold text-accent'
                  : 'border-line text-muted')
              }
            >
              {toArabicDigits(target)}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={resetTasbih}
          className="mt-3 rounded-[11px] border border-line px-4 py-1.5 text-[12px] text-muted"
        >
          ابدأ من جديد
        </button>
      </Card>

      <Card className="text-[12px] leading-relaxed text-muted">
        <p className="mb-1 font-semibold text-ink">أذكار بعد الصلاة</p>
        <p>سبحان الله (٣٣) · الحمد لله (٣٣) · الله أكبر (٣٣) — اجمعهم في دورة واحدة باختيار ٩٩.</p>
      </Card>
    </div>
  );
}
