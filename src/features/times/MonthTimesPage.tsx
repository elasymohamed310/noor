import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon';
import { formatClock, toArabicDigits } from '../../lib/format';
import { daySlots } from '../../lib/prayer';
import { hijriDate } from '../../lib/hijri';
import { useSettings } from '../../app/store';

const HEADERS = ['اليوم', 'فجر', 'شروق', 'ظهر', 'عصر', 'مغرب', 'عشاء'];

export function MonthTimesPage() {
  const city = useSettings((s) => s.city);
  const method = useSettings((s) => s.method);
  const madhab = useSettings((s) => s.madhab);
  const adjustments = useSettings((s) => s.adjustments);
  const hijriOffset = useSettings((s) => s.hijriOffset);

  const today = new Date();
  const monthName = new Intl.DateTimeFormat('ar-EG', { month: 'long', year: 'numeric' }).format(today);

  const rows = useMemo(() => {
    const year = today.getFullYear();
    const month = today.getMonth();
    const days = new Date(year, month + 1, 0).getDate();
    return Array.from({ length: days }, (_, i) => {
      const date = new Date(year, month, i + 1);
      const slots = daySlots(date, city, { method, madhab, adjustments });
      return {
        day: i + 1,
        isToday: i + 1 === today.getDate(),
        hijri: hijriDate(date, hijriOffset).day,
        times: slots.map((slot) => formatClock(slot.at)),
      };
    });
  }, [city, method, madhab, adjustments, hijriOffset]);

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
          <h1 className="text-[16px] font-bold">مواقيت {monthName}</h1>
          <p className="text-[11.5px] text-muted">{city.name}</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-[18px] border border-line bg-card shadow-[var(--shadow-card)]">
        <table className="w-full border-collapse text-center">
          <thead>
            <tr className="bg-accent-soft text-[11px] text-accent">
              {HEADERS.map((h) => (
                <th key={h} className="py-2 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.day}
                className={
                  'border-t border-line text-[10px] ' + (row.isToday ? 'bg-accent-soft/50 font-semibold' : '')
                }
              >
                <td className="num py-1.5">
                  {toArabicDigits(row.day)}
                  <span className="block text-[8.5px] font-normal text-muted">{row.hijri}</span>
                </td>
                {row.times.map((time, i) => (
                  <td key={i} className="num whitespace-nowrap py-1.5">
                    {time}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="pb-2 text-center text-[11px] text-muted">
        الأوقات بتوقيت جهازك · طريقة {method === 'egyptian' ? 'الهيئة المصرية' : 'مختارة من الإعدادات'}
      </p>
    </div>
  );
}
