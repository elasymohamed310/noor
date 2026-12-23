import { useMemo, useState } from 'react';
import { Card, SectionTitle } from '../../components/ui/Card';
import { Icon } from '../../components/ui/Icon';
import { PageHeader } from '../../components/ui/PageHeader';
import { toArabicDigits } from '../../lib/format';
import { HIJRI_MONTHS, hijriNumbers, weekdayName } from '../../lib/hijri';
import { DISPUTED_LABEL, nextFastingDays, occasionsInMonth, upcomingOccasions } from '../../lib/occasions';
import { useSettings } from '../../app/store';

const WEEKDAYS = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];

const shortDate = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long' });

export function CalendarPage() {
  const hijriOffset = useSettings((s) => s.hijriOffset);
  const [cursor, setCursor] = useState(() => new Date());
  const today = new Date();

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const monthLabel = new Intl.DateTimeFormat('ar-EG', { month: 'long', year: 'numeric' }).format(cursor);

  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = useMemo(() => {
    const list: { date: Date | null; hijriDay: string; isToday: boolean }[] = [];
    for (let i = 0; i < firstWeekday; i++) list.push({ date: null, hijriDay: '', isToday: false });
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(year, month, d);
      list.push({
        date,
        hijriDay: toArabicDigits(hijriNumbers(date, hijriOffset).day),
        isToday:
          date.getDate() === today.getDate() &&
          date.getMonth() === today.getMonth() &&
          date.getFullYear() === today.getFullYear(),
      });
    }
    return list;
  }, [year, month, daysInMonth, firstWeekday, hijriOffset]);

  const monthOccasions = useMemo(() => occasionsInMonth(year, month, hijriOffset), [year, month, hijriOffset]);
  const upcoming = useMemo(() => upcomingOccasions(today, hijriOffset).slice(0, 5), [hijriOffset]);
  const fasting = useMemo(() => nextFastingDays(today, hijriOffset), [hijriOffset]);

  const shiftMonth = (delta: number) => {
    setCursor(new Date(year, month + delta, 1));
  };

  const hijriOfMonth = hijriNumbers(new Date(year, month, 15), hijriOffset);

  return (
    <div className="fade-up space-y-3">
      <PageHeader
        to="/"
        title="التقويم والمناسبات"
        subtitle={`${monthLabel} · ${HIJRI_MONTHS[hijriOfMonth.month - 1]} ${toArabicDigits(hijriOfMonth.year)} هـ`}
      />

      <Card className="p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="الشهر السابق"
            className="grid h-11 w-11 place-items-center rounded-[var(--radius-md)] border border-line text-muted active:bg-surface-2"
          >
            <Icon name="back" size={17} />
          </button>
          <span className="text-[13.5px] font-semibold">{monthLabel}</span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="الشهر التالي"
            className="grid h-11 w-11 rotate-180 place-items-center rounded-[var(--radius-md)] border border-line text-muted active:bg-surface-2"
          >
            <Icon name="back" size={17} />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-muted">
          {WEEKDAYS.map((day) => (
            <span key={day} className="py-1">
              {day}
            </span>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1 text-center">
          {cells.map((cell, i) => (
            <div
              key={i}
              className={
                'flex h-12 flex-col items-center justify-center rounded-[var(--radius-sm)] ' +
                (cell.date
                  ? cell.isToday
                    ? 'bg-accent font-semibold text-white shadow-[var(--shadow-1)]'
                    : 'bg-bg'
                  : '')
              }
            >
              {cell.date && (
                <>
                  <span className="num text-[12.5px] font-semibold leading-none">
                    {toArabicDigits(cell.date.getDate())}
                  </span>
                  <span
                    className={
                      'num mt-0.5 text-[9px] leading-none ' + (cell.isToday ? 'text-white/80' : 'text-muted')
                    }
                  >
                    {cell.hijriDay}
                  </span>
                </>
              )}
            </div>
          ))}
        </div>
      </Card>

      {monthOccasions.length > 0 && (
        <div>
          <SectionTitle>مناسبات الشهر</SectionTitle>
          <Card className="divide-y divide-line p-0">
            {monthOccasions.map((item) => (
              <div
                key={item.id + item.date.toISOString()}
                className="flex min-h-[44px] items-center gap-2 px-3.5 py-2 text-[12px]"
              >
                <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold/70" />
                <span className="flex-1">
                  {item.name} {item.note ? `(${item.note})` : ''}
                  {item.disputed && <span className="text-muted"> ({DISPUTED_LABEL})</span>}
                </span>
                <span className="num shrink-0 text-[11.5px] text-muted">
                  {toArabicDigits(item.date.getDate())} {monthLabel.split(' ')[0]}
                </span>
              </div>
            ))}
          </Card>
        </div>
      )}

      <div>
        <SectionTitle>الجاي</SectionTitle>
        <Card className="divide-y divide-line p-0">
          {upcoming.map((item) => (
            <div key={item.id + item.date.toISOString()} className="flex min-h-[44px] items-center gap-2 px-3.5 py-2 text-[12.5px]">
              <span className="flex-1">
                {item.name}
                {item.disputed && <span className="text-[10.5px] text-muted"> ({DISPUTED_LABEL})</span>}
              </span>
              <span className="shrink-0 text-[11.5px] text-muted">
                {item.daysAway === 0 ? 'النهارده' : `فاضل ${toArabicDigits(item.daysAway)} يوم`}
              </span>
            </div>
          ))}
        </Card>
        <p className="px-1 pt-2 text-[10.5px] leading-relaxed text-muted">
          التواريخ تقديرية على تقويم أم القرى؛ رمضان والعيدين بيتأكدوا برؤية الهلال، ودار الإفتاء المصرية
          ممكن تختلف يوم. تقدر تعدّل اليوم من الإعدادات. المناسبات اللي عليها «مختلف فيها» العلماء
          مختلفين في حكمها، والتطبيق بيعرض تاريخها بس.
        </p>
      </div>

      <div>
        <SectionTitle>صيام</SectionTitle>
        <Card className="divide-y divide-line p-0">
          {fasting.weekdays.map((item) => (
            <div key={item.label + item.date.toISOString()} className="flex min-h-[44px] items-center gap-2 px-3.5 py-2 text-[12.5px]">
              <span className="flex-1">{item.label}</span>
              <span className="num shrink-0 text-[11.5px] text-muted">
                {weekdayName(item.date)} · {shortDate.format(item.date)}
              </span>
            </div>
          ))}
          {fasting.whiteDays.slice(0, 1).map((item) => (
            <div key={item.label} className="flex min-h-[44px] items-center gap-2 px-3.5 py-2 text-[12.5px]">
              <span className="flex-1">الأيام البيض</span>
              <span className="num shrink-0 text-[11.5px] text-muted">
                {weekdayName(item.date)} · {shortDate.format(item.date)}
              </span>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}
