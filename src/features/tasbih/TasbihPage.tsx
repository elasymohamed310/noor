import { useMemo } from 'react';
import { Card, SectionTitle } from '../../components/ui/Card';
import { Icon } from '../../components/ui/Icon';
import { PageHeader } from '../../components/ui/PageHeader';
import { ChoiceGroup } from '../../components/ui/Choice';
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
      <PageHeader
        to="/"
        title="السبحة"
        subtitle={tasbih.total > 0 ? `إجمالي النهارده ${toArabicDigits(tasbih.total)}` : 'ابدأ عدّاد النهارده'}
      />

      <Card className="text-center">
        <div className="relative mx-auto grid h-60 w-60 place-items-center">
          <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full -rotate-90">
            <circle cx="60" cy="60" r="54" fill="none" stroke="var(--line)" strokeWidth="6" />
            {progress > 0 && (
              <circle
                cx="60"
                cy="60"
                r="54"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={`${progress * 339} 339`}
                className="transition-[stroke-dasharray] duration-200"
              />
            )}
          </svg>
          <button
            type="button"
            onClick={tap}
            aria-label="عدّ التسبيحة"
            className="grid h-44 w-44 place-items-center rounded-full border border-line bg-surface-2 shadow-[var(--shadow-1)] transition-transform active:scale-[0.98]"
          >
            <span>
              <span
                className={
                  'num block font-bold leading-none text-accent ' +
                  (tasbih.count === 0 ? 'text-[24px]' : 'text-[44px]')
                }
              >
                {tasbih.count === 0 ? 'ابدأ' : toArabicDigits(tasbih.count)}
              </span>
              <span className="num mt-1 block text-[11.5px] text-muted">
                من {toArabicDigits(tasbih.target)}
              </span>
            </span>
          </button>
        </div>

        <p className="mt-1 text-[12px] text-muted">
          {rounds > 0 ? `خلّصت ${toArabicDigits(rounds)} دورة · ` : ''}دوس في أي مكان في الدايرة
        </p>

        <div className="mt-4">
          <ChoiceGroup
            columns={4}
            label="الهدف"
            value={tasbih.target}
            options={TARGETS.map((target) => ({ id: target, label: toArabicDigits(target) }))}
            onChange={setTasbihTarget}
          />
        </div>

        <button
          type="button"
          onClick={resetTasbih}
          className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-md)] border border-line px-4 text-[12px] text-muted active:bg-surface-2"
        >
          <Icon name="refresh" size={15} />
          ابدأ من جديد
        </button>
      </Card>

      <div>
        <SectionTitle>بعد الصلاة</SectionTitle>
        <Card className="text-[12.5px] leading-relaxed text-muted">
          <p className="mb-1 font-semibold text-ink">أذكار بعد الصلاة</p>
          <p>سبحان الله (٣٣) · الحمد لله (٣٣) · الله أكبر (٣٣) — اجمعهم في دورة واحدة باختيار ٩٩.</p>
        </Card>
      </div>
    </div>
  );
}
