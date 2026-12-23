import { useEffect, useState } from 'react';
import { Card, SectionTitle } from '../../components/ui/Card';
import { PageHeader } from '../../components/ui/PageHeader';
import { toArabicDigits } from '../../lib/format';
import { todayKey, useSettings } from '../../app/store';
import {
  adhkarProgress,
  khatmaStats,
  prayerStreak,
  prayerTotals,
  recentDays,
  tasbihStats,
  trackingSpan,
} from '../../lib/stats';
import type { AdhkarSection } from '../../types';

/**
 * The stats panel: only what the app already stores, read here and nothing
 * written. No new counters, no duplicated data.
 */
export function StatsPage() {
  const prayerLog = useSettings((s) => s.prayerLog);
  const khatma = useSettings((s) => s.khatma);
  const progress = useSettings((s) => s.adhkarProgress);
  const adhkarDay = useSettings((s) => s.adhkarDay);
  const tasbih = useSettings((s) => s.tasbih);
  const [adhkarTotal, setAdhkarTotal] = useState(0);

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}data/adhkar.json`)
      .then((res) => res.json())
      .then((data: AdhkarSection[]) => setAdhkarTotal(data.reduce((sum, s) => sum + s.items.length, 0)))
      .catch(() => setAdhkarTotal(0));
  }, []);

  const today = todayKey();
  const streak = prayerStreak(prayerLog, today);
  const week = prayerTotals(prayerLog, today, 7);
  const days = recentDays(prayerLog, today, 7);
  const span = trackingSpan(prayerLog, today);
  const khatmaNow = khatmaStats(khatma, today);
  const dhikr = adhkarProgress(adhkarDay === today ? progress : {}, adhkarTotal);
  const beads = tasbihStats(tasbih, today);

  const stat = (label: string, value: string, hint?: string) => (
    <div className="rounded-[14px] border border-line bg-bg px-3 py-2.5">
      <p className="text-[11px] text-muted">{label}</p>
      <p className="num text-[17px] font-semibold">{value}</p>
      {hint && <p className="text-[10.5px] text-muted">{hint}</p>}
    </div>
  );

  return (
    <div className="fade-up space-y-3">
      <PageHeader
        to="/"
        title="إحصائياتي"
        subtitle="كل الأرقام دي من بيانات التطبيق نفسها، مفيش حاجة بتتبعت لأي مكان"
      />

      <SectionTitle>الصلوات</SectionTitle>
      <Card className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          {stat('سلسلة أيام متتالية', `${toArabicDigits(streak)} يوم`, 'يوم كامل بخمس صلوات')}
          {stat('آخر ٧ أيام', `${toArabicDigits(week.prayed)} من ${toArabicDigits(week.days * 5)}`, 'صلاة معلّمة')}
          {stat('أيام كاملة', toArabicDigits(week.completeDays), 'خلال آخر ٧ أيام')}
          {stat('مدة المتابعة', `${toArabicDigits(span)} يوم`, 'من أول يوم سجّلت فيه')}
        </div>
        <ul className="divide-y divide-line rounded-[12px] border border-line">
          {days.map((day) => (
            <li key={day.day} className="flex items-center justify-between px-3 py-2 text-[12.5px]">
              <span className="num text-muted">{toArabicDigits(day.day.slice(5).replace('-', '/'))}</span>
              <span className="flex items-center gap-1.5">
                {[0, 1, 2, 3, 4].map((i) => (
                  <span
                    key={i}
                    className={
                      'h-2.5 w-2.5 rounded-full ' +
                      (day.prayed > i ? 'bg-accent' : day.prayed + day.missed > i ? 'bg-danger/60' : 'bg-line')
                    }
                  />
                ))}
              </span>
              <span className="text-[11px] text-muted">
                {toArabicDigits(day.prayed)} مصلّية
                {day.missed > 0 ? ` · ${toArabicDigits(day.missed)} فايتة` : ''}
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <SectionTitle>الختمة</SectionTitle>
      <Card className="grid grid-cols-2 gap-2">
        {stat('صفحات مقروءة', toArabicDigits(khatmaNow.pagesRead), `من ${toArabicDigits(604)} صفحة`)}
        {stat('سلسلة الورد', `${toArabicDigits(khatmaNow.streak)} يوم`, 'أيام فيها قراءة متصلة')}
        {stat(
          'التقدم',
          `${toArabicDigits(khatmaNow.percent)}٪`,
          khatma ? `الورد ${toArabicDigits(khatmaNow.perDay)} صفحة` : 'الختمة مش مفتوحة',
        )}
        {stat('ختمات كاملة', toArabicDigits(khatmaNow.completed))}
      </Card>

      <SectionTitle>الأذكار والتسبيح</SectionTitle>
      <Card className="grid grid-cols-2 gap-2">
        {stat(
          'أذكار النهارده',
          `${toArabicDigits(dhikr.percent)}٪`,
          `${toArabicDigits(dhikr.touched)} من ${toArabicDigits(dhikr.total)} ذكر`,
        )}
        {stat('تسبيح النهارده', toArabicDigits(beads.today), `الهدف ${toArabicDigits(beads.target)}`)}
        {stat('إجمالي التسبيح', toArabicDigits(beads.total))}
        {stat('الأيام المسجّلة', `${toArabicDigits(Object.keys(prayerLog).length)} يوم`, 'في متتبع الصلوات')}
      </Card>
    </div>
  );
}
