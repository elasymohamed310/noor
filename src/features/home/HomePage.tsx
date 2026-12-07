import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../../components/ui/Card';
import { Icon, type IconName } from '../../components/ui/Icon';
import { useNow } from '../../hooks/useNow';
import { countdown, formatClock, toArabicDigits } from '../../lib/format';
import { ayahHref } from '../../lib/links';
import { portionFor } from '../../lib/khatma';
import { hijriDate, weekdayName } from '../../lib/hijri';
import { daySlots, nextPrayer } from '../../lib/prayer';
import { todayKey, useSettings } from '../../app/store';
import { CityPicker } from '../location/CityPicker';

const QUICK: { to: string; label: string; icon: IconName; hint: string }[] = [
  { to: '/quran', label: 'السور والتفسير', icon: 'book', hint: '١١٤ سورة' },
  { to: '/adhkar', label: 'الأذكار', icon: 'beads', hint: 'صباح ومساء ونوم' },
  { to: '/qibla', label: 'القبلة', icon: 'compass', hint: 'اتجاه الكعبة' },
  { to: '/tasbih', label: 'السبحة', icon: 'clock', hint: 'عداد وورد' },
  { to: '/calendar', label: 'التقويم', icon: 'sun', hint: 'مناسبات وصيام' },
  { to: '/mushaf/1', label: 'المصحف', icon: 'book', hint: '٦٠٤ صفحة' },
  { to: '/khatma', label: 'الختمة', icon: 'bookmark', hint: 'ورد يومي' },
  { to: '/times', label: 'مواقيت الشهر', icon: 'moon', hint: 'جدول كامل' },
];

export function HomePage() {
  const now = useNow(1000);
  const city = useSettings((s) => s.city);
  const method = useSettings((s) => s.method);
  const madhab = useSettings((s) => s.madhab);
  const adjustments = useSettings((s) => s.adjustments);
  const hijriOffset = useSettings((s) => s.hijriOffset);
  const lastRead = useSettings((s) => s.lastRead);
  const mushafPage = useSettings((s) => s.mushafPage);
  const khatma = useSettings((s) => s.khatma);
  const [pickerOpen, setPickerOpen] = useState(false);

  const dayKey = now.toDateString();
  const options = { method, madhab, adjustments };
  const slots = useMemo(() => daySlots(now, city, options), [dayKey, city, method, madhab, adjustments]);
  const next = nextPrayer(now, city, options);
  const cd = countdown(next.remaining);
  const hijri = hijriDate(now, hijriOffset);

  const currentIndex = slots.reduce((acc, slot, i) => (slot.at.getTime() <= now.getTime() ? i : acc), -1);
  const todayPortion = khatma ? portionFor(khatma, todayKey(now)) : null;

  return (
    <div className="fade-up space-y-3.5">
      <section className="relative overflow-hidden rounded-[var(--radius-xl)] bg-gradient-to-br from-hero-from to-hero-to p-4 text-white shadow-[var(--shadow-2)]">
        <div className="relative">
          <div className="flex items-center justify-between text-[12.5px] text-white/90">
            <span>الصلاة الجاية</span>
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="flex min-h-[44px] items-center gap-1 rounded-full bg-white/15 px-3 py-1.5"
            >
              <Icon name="pin" size={13} />
              {city.name}
            </button>
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-[26px] font-bold">{next.slot.name}</span>
            <span className="text-[16px] text-white/90">{formatClock(next.slot.at)}</span>
            {next.tomorrow && <span className="text-[12px] text-white/90">بكرة</span>}
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <small className="text-[12px] font-normal text-white/90">فاضل</small>
            <span className="text-[30px] font-bold tracking-tight">{cd.label}</span>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-white/20 pt-2.5 text-[12.5px] text-white/90">
            <span>{weekdayName(now)}</span>
            <span title="تقويم أم القرى، ودار الإفتاء ممكن تختلف يوم">
              {hijri.text}
              <small className="ms-1 text-[10px] text-white/85">(أم القرى)</small>
            </span>
          </div>
        </div>
      </section>

      <Card className="p-0">
        <div className="flex items-center justify-between px-4 pb-0.5 pt-3.5">
          <h2 className="text-[13.5px] font-semibold">كمّل من حيث ما وقفت</h2>
          <Link to="/mushaf/1" className="-my-2 inline-flex min-h-[44px] items-center px-1 text-[12px] text-accent">
            المصحف
          </Link>
        </div>
        <div className="space-y-2 px-4 pb-3.5 pt-2">
          <Link
            to={lastRead ? ayahHref(lastRead.surah, lastRead.ayah) : '/quran/1'}
            className="flex items-center gap-2.5 rounded-[14px] border border-line bg-card px-3 py-2.5"
          >
            <Icon name="bookmark" size={16} className="shrink-0 text-accent" />
            <span className="min-w-0 flex-1">
              <span className="block break-words text-[13px] font-semibold">
                {lastRead
                  ? `سورة ${lastRead.name ?? toArabicDigits(lastRead.surah)} · آية ${toArabicDigits(lastRead.ayah)}`
                  : 'لسه ما علّمتش موضع'}
              </span>
              <span className="block text-[11px] text-muted">
                {lastRead ? 'آخر موضع قراءة — دوس تكمّل منه' : 'افتح سورة ودوس على العلامة تحفظ موضعك'}
              </span>
            </span>
            <Icon name="back" size={14} className="rotate-180 text-muted" />
          </Link>

          <Link
            to={`/mushaf/${mushafPage}`}
            className="flex items-center gap-2.5 rounded-[14px] border border-line bg-card px-3 py-2.5"
          >
            <Icon name="book" size={16} className="shrink-0 text-accent" />
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold">
                آخر صفحة فتحتها: {toArabicDigits(mushafPage)}
              </span>
              <span className="block text-[11px] text-muted">ارجع لنفس الصفحة في المصحف</span>
            </span>
            <Icon name="back" size={14} className="rotate-180 text-muted" />
          </Link>

          {todayPortion && (
            <Link
              to="/khatma"
              className="flex items-center gap-2.5 rounded-[14px] border border-line bg-card px-3 py-2.5"
            >
              <Icon name="beads" size={16} className="shrink-0 text-accent" />
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold">
                  ورد النهارده: {toArabicDigits(todayPortion.doneToday)} من{' '}
                  {toArabicDigits(todayPortion.target)} صفحة
                </span>
                <span className="block text-[11px] text-muted">
                  {todayPortion.doneTodayEnough
                    ? 'خلصت وردك النهارده، تقبّل الله'
                    : `فاضل ${toArabicDigits(Math.max(0, todayPortion.target - todayPortion.doneToday))} صفحة — افتح الختمة`}
                </span>
              </span>
              <Icon name="back" size={14} className="rotate-180 text-muted" />
            </Link>
          )}
        </div>
      </Card>

      <Card className="p-0">
        <div className="flex items-center justify-between px-4 pb-1 pt-3.5">
          <h2 className="text-[13.5px] font-semibold">مواقيت النهارده</h2>
          <Link to="/times" className="-my-2 inline-flex min-h-[44px] items-center px-1 text-[12px] text-accent">
            مواقيت الشهر
          </Link>
        </div>
        <ul className="divide-y divide-line">
          {slots.map((slot, i) => {
            const isCurrent = i === currentIndex;
            const isNext = !next.tomorrow && slot.key === next.slot.key;
            return (
              <li
                key={slot.key}
                className={'flex items-center justify-between px-4 py-2.5 ' + (isNext ? 'bg-accent-soft/60' : '')}
              >
                <span className="flex items-center gap-2">
                  <Icon
                    name={slot.key === 'sunrise' ? 'sun' : 'clock'}
                    size={16}
                    className={isNext ? 'text-accent' : 'text-muted'}
                  />
                  <span className={isNext ? 'font-semibold text-accent' : ''}>{slot.name}</span>
                  {isCurrent && slot.isPrayer && (
                    <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[10.5px] text-accent">
                      دلوقتي
                    </span>
                  )}
                </span>
                <span className={'num text-[14px] ' + (isNext ? 'font-semibold text-accent' : 'text-muted')}>
                  {formatClock(slot.at)}
                </span>
              </li>
            );
          })}
        </ul>
      </Card>

      <div className="grid grid-cols-3 gap-2.5">        {QUICK.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="rounded-[18px] border border-line bg-card p-3 text-center shadow-[var(--shadow-card)] active:scale-[0.98]"
          >
            <span className="mx-auto mb-1.5 grid h-10 w-10 place-items-center rounded-[14px] bg-accent-soft text-accent">
              <Icon name={item.icon} size={20} />
            </span>
            <span className="block text-[13px] font-semibold">{item.label}</span>
            <span className="block text-[10.5px] text-muted">{item.hint}</span>
          </Link>
        ))}
      </div>

      <p className="px-1 pb-2 text-center text-[11px] text-muted">
        طريقة الحساب: {method === 'egyptian' ? 'الهيئة المصرية العامة للمساحة' : 'حسب الإعدادات'}
      </p>

      {pickerOpen && <CityPicker onClose={() => setPickerOpen(false)} />}
    </div>
  );
}
