import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../../components/ui/Card';
import { Icon } from '../../components/ui/Icon';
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
      <div className="flex items-center gap-2">
        <Link
          to="/"
          aria-label="رجوع"
          className="grid h-11 w-11 place-items-center rounded-[12px] border border-line bg-card"
        >
          <Icon name="back" size={18} />
        </Link>
        <div>
          <h1 className="text-[16.5px] font-bold">التقويم والمناسبات</h1>
          <p className="text-[11px] text-muted">
            {monthLabel} · {HIJRI_MONTHS[hijriOfMonth.month - 1]} {toArabicDigits(hijriOfMonth.year)} هـ
          </p>
        </div>
      </div>

      <Card className="p-3">
        <div className="mb-2 flex items-center justify-between">
          <button type="button" onClick={() => shiftMonth(-1)} aria-label="الشهر السابق" className="text-muted">
            <Icon name="back" size={17} />
          </button>
          <span className="text-[13px] font-semibold">{monthLabel}</span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="الشهر التالي"
            className="rotate-180 text-muted"
          >
            <Icon name="back" size={17} />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-muted">
          {WEEKDAYS.map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1 text-center">
          {cells.map((cell, i) => (
            <div
              key={i}
              className={
                'flex h-12 flex-col items-center justify-center rounded-[10px] ' +
                (cell.date
                  ? cell.isToday
                    ? 'bg-accent text-white'
                    : 'bg-bg'
                  : '')
              }
            >
              {cell.date && (
                <>
                  <span className="num text-[12.5px] font-semibold">{toArabicDigits(cell.date.getDate())}</span>
                  <span className={'num text-[9px] ' + (cell.isToday ? 'text-white/80' : 'text-muted')}>
                    {cell.hijriDay}
                  </span>
                </>
              )}
            </div>
          ))}
        </div>
      </Card>

      {monthOccasions.length > 0 && (
        <Card className="space-y-1.5">
          <p className="text-[12.5px] font-semibold">مناسبات الشهر</p>
          {monthOccasions.map((item) => (
            <p key={item.id + item.date.toISOString()} className="text-[12px] text-muted">
              <span className="text-ink">{toArabicDigits(item.date.getDate())} {monthLabel.split(' ')[0]}</span> ·{' '}
              {item.name} {item.note ? `(${item.note})` : ''}
              {item.disputed && <span className="text-ink/80"> ({DISPUTED_LABEL})</span>}
            </p>
          ))}
        </Card>
      )}

      <Card className="space-y-2">
        <p className="text-[12.5px] font-semibold">الجاي</p>
        {upcoming.map((item) => (
          <div key={item.id + item.date.toISOString()} className="flex items-center justify-between text-[12px]">
            <span>
              {item.name}
              {item.disputed && <span className="text-[10.5px] text-ink/80"> ({DISPUTED_LABEL})</span>}
            </span>
            <span className="text-muted">
              {item.daysAway === 0 ? 'النهارده' : `فاضل ${toArabicDigits(item.daysAway)} يوم`}
            </span>
          </div>
        ))}
        <p className="pt-1 text-[10.5px] leading-relaxed text-muted">
          التواريخ تقديرية على تقويم أم القرى؛ رمضان والعيدين بيتأكدوا برؤية الهلال، ودار الإفتاء المصرية ممكن تختلف يوم. تقدر تعدّل اليوم من الإعدادات. المناسبات اللي عليها "مختلف فيها" العلماء مختلفين في حكمها، والتطبيق بيعرض تاريخها بس.
        </p>
      </Card>

      <Card className="space-y-1.5">
        <p className="text-[12.5px] font-semibold">صيام</p>
        {fasting.weekdays.map((item) => (
          <div key={item.label + item.date.toISOString()} className="flex items-center justify-between text-[12px]">
            <span>{item.label}</span>
            <span className="text-muted">
              {weekdayName(item.date)} · {shortDate.format(item.date)}
            </span>
          </div>
        ))}
        {fasting.whiteDays.slice(0, 1).map((item) => (
          <div key={item.label} className="flex items-center justify-between text-[12px]">
            <span>الأيام البيض</span>
            <span className="text-muted">
              {weekdayName(item.date)} · {shortDate.format(item.date)}
            </span>
          </div>
        ))}
      </Card>
    </div>
  );
}
