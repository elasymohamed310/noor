import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../../components/ui/Card';
import { Icon } from '../../components/ui/Icon';
import { HOME_MORE, HOME_PRIMARY } from '../../lib/navigation';
import { useNow } from '../../hooks/useNow';
import { countdown, formatClock, toArabicDigits } from '../../lib/format';
import { ayahHref } from '../../lib/links';
import { portionFor } from '../../lib/khatma';
import { hijriDate, weekdayName } from '../../lib/hijri';
import { isRamadan, nextRamadanEvent, normaliseRamadan, ramadanDay, ramadanTimes } from '../../lib/ramadan';
import { travelSuggestion } from '../../lib/travel';
import { daySlots, nextPrayer } from '../../lib/prayer';
import { todayKey, useSettings } from '../../app/store';
import { markFor } from '../../lib/prayerLog';
import { dayScore, prayerStreak, prayerTotals } from '../../lib/stats';
import { hadithForDay } from '../../lib/hadith';
import { useShareImage } from '../share/ShareImage';
import { CityPicker } from '../location/CityPicker';
import type { City } from '../../types';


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
  const prayerLog = useSettings((s) => s.prayerLog);
  const markPrayer = useSettings((s) => s.markPrayer);
  const { share: shareImage, overlay: shareOverlay } = useShareImage();
  const [pickerOpen, setPickerOpen] = useState(false);
  const setCity = useSettings((s) => s.setCity);
  const ramadanSetting = normaliseRamadan(useSettings((s) => s.notif.ramadan));
  const [travel, setTravel] = useState<{ city: City; km: number } | null>(null);

  /**
   * Offer to change the city when he is far from it. Only when the phone has
   * already granted location to the app — never a permission prompt on open —
   * and never a silent change: it is one banner he can ignore.
   */
  useEffect(() => {
    let alive = true;
    const dismissedKey = `noor-travel-dismissed-${todayKey()}`;
    if (typeof navigator === 'undefined' || !navigator.geolocation || !navigator.permissions) return;
    if (localStorage.getItem(dismissedKey)) return;
    navigator.permissions
      .query({ name: 'geolocation' as PermissionName })
      .then((permission) => {
        if (permission.state !== 'granted') return;
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            fetch(`${import.meta.env.BASE_URL}data/cities.json`)
              .then((res) => res.json())
              .then((cities: City[]) => {
                if (!alive) return;
                const suggestion = travelSuggestion(city, { lat: pos.coords.latitude, lng: pos.coords.longitude }, cities);
                if (suggestion) setTravel({ city: suggestion.city, km: suggestion.km });
              })
              .catch(() => undefined);
          },
          () => undefined,
          { maximumAge: 600000, timeout: 8000 },
        );
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [city]);

  const dayKey = now.toDateString();
  const options = { method, madhab, adjustments };
  const slots = useMemo(() => daySlots(now, city, options), [dayKey, city, method, madhab, adjustments]);
  const next = nextPrayer(now, city, options);
  const cd = countdown(next.remaining);
  const hijri = hijriDate(now, hijriOffset);

  const currentIndex = slots.reduce((acc, slot, i) => (slot.at.getTime() <= now.getTime() ? i : acc), -1);
  const todayPortion = khatma ? portionFor(khatma, todayKey(now)) : null;
  const today = todayKey(now);
  const streak = prayerStreak(prayerLog, today);
  const week = prayerTotals(prayerLog, today, 7);
  const todayScore = dayScore(prayerLog, today);
  const hadith = hadithForDay(today);

  // the prayer after the next one, so the card answers "and then what?"
  const prayersToday = slots.filter((slot) => slot.isPrayer);
  const tomorrowSlots = daySlots(
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12),
    city,
    options,
  ).filter((slot) => slot.isPrayer);
  const afterNext = next.tomorrow
    ? tomorrowSlots[1] ?? null
    : prayersToday[prayersToday.findIndex((slot) => slot.key === next.slot.key) + 1] ?? tomorrowSlots[0] ?? null;
  const afterNextIsTomorrow = next.tomorrow || prayersToday[prayersToday.length - 1]?.key === next.slot.key;

  const inRamadan = isRamadan(now, hijriOffset);
  const ramadanTimesToday = inRamadan ? ramadanTimes(now, city, options, ramadanSetting.minutesBefore) : null;
  const ramadanEvent = ramadanTimesToday ? nextRamadanEvent(now, ramadanTimesToday) : null;

  return (
    <div className="fade-up space-y-3.5">
      {travel && (
        <Card className="flex items-center justify-between gap-2 border-gold/40 p-3">
          <div className="min-w-0">
            <p className="text-[12.5px] font-semibold">انت في مدينة تانية</p>
            <p className="text-[11px] text-muted">
              أقرب مدينة عندك: {travel.city.name} (على بعد {toArabicDigits(Math.round(travel.km))} كم). أحدّث المواقيت؟
            </p>
          </div>
          <div className="flex shrink-0 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setCity(travel.city);
                setTravel(null);
              }}
              className="min-h-[40px] rounded-[11px] bg-accent px-3 text-[12px] font-semibold text-white"
            >
              حدّث
            </button>
            <button
              type="button"
              onClick={() => {
                localStorage.setItem(`noor-travel-dismissed-${todayKey()}`, '1');
                setTravel(null);
              }}
              className="min-h-[40px] rounded-[11px] border border-line px-3 text-[12px] text-muted"
            >
              مش دلوقتي
            </button>
          </div>
        </Card>
      )}

      {inRamadan && ramadanTimesToday && ramadanEvent && (
        <Card className="space-y-1.5 border-gold/40 p-3">
          <div className="flex items-center justify-between">
            <p className="text-[12.5px] font-semibold text-gold">
              رمضان {toArabicDigits(ramadanDay(now, hijriOffset))}
            </p>
            <p className="num text-[11px] text-muted">
              الإمساك {formatClock(ramadanTimesToday.imsak)} · الفطار {formatClock(ramadanTimesToday.iftar)}
            </p>
          </div>
          <p className="text-[13px]">
            فاضل على {ramadanEvent.kind === 'imsak' ? 'الإمساك' : 'الفطار'}:{' '}
            <span className="num font-semibold">
              {countdown(Math.max(0, ramadanEvent.at.getTime() - now.getTime())).label}
            </span>
          </p>
        </Card>
      )}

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
            <span className="text-[18px] font-semibold text-white">{formatClock(next.slot.at)}</span>
            {next.tomorrow && <span className="text-[12px] text-white/90">بكرة</span>}
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <small className="text-[12px] font-normal text-white/90">فاضل</small>
            <span className="text-[30px] font-bold tracking-tight">{cd.label}</span>
          </div>
          {afterNext && (
            <p className="mt-1 text-[12.5px] text-white/85">
              بعدها {afterNext.name} {formatClock(afterNext.at)}
              {afterNextIsTomorrow ? ' بكرة' : ''}
            </p>
          )}
          <div className="mt-3 flex items-center justify-between border-t border-white/20 pt-2.5 text-[12.5px] text-white/90">
            <span>{weekdayName(now)}</span>
            <span title="تقويم أم القرى، ودار الإفتاء ممكن تختلف يوم">
              {hijri.text}
              <small className="ms-1 text-[10px] text-white/85">(أم القرى)</small>
            </span>
          </div>
        </div>
      </section>

      <Card className="flex items-start gap-2.5 border-gold/30 p-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[12px] bg-gold/15 text-gold">
          <Icon name="book" size={16} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11.5px] font-semibold text-gold">حديث اليوم</p>
            <button
              type="button"
              onClick={() =>
                shareImage({
                  text: hadith.text,
                  reference: `${hadith.source} — ${hadith.grading}`,
                  kind: 'hadith',
                })
              }
              aria-label="مشاركة حديث اليوم كصورة"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted"
            >
              <Icon name="share" size={14} />
            </button>
          </div>
          <p className="line-clamp-2 text-[13px] leading-[1.95]">{hadith.text}</p>
          <p className="mt-0.5 truncate text-[10.5px] text-muted">
            {hadith.narrator} — {hadith.source} · {hadith.grading}
          </p>
        </div>
      </Card>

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
                <span className="flex items-center gap-1.5">
                  <span className={'num text-[14px] ' + (isNext ? 'font-semibold text-accent' : 'text-muted')}>
                    {formatClock(slot.at)}
                  </span>
                  {slot.isPrayer && (
                    <span className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`${slot.name}: صليتها`}
                        aria-pressed={markFor(prayerLog, today, slot.key) === 'prayed'}
                        onClick={() => markPrayer(today, slot.key, 'prayed')}
                        className={
                          'grid h-8 w-8 place-items-center rounded-full border ' +
                          (markFor(prayerLog, today, slot.key) === 'prayed'
                            ? 'border-accent bg-accent text-white'
                            : 'border-line text-muted')
                        }
                      >
                        <Icon name="check" size={13} />
                      </button>
                      <button
                        type="button"
                        aria-label={`${slot.name}: فاتتني`}
                        aria-pressed={markFor(prayerLog, today, slot.key) === 'missed'}
                        onClick={() => markPrayer(today, slot.key, 'missed')}
                        className={
                          'grid h-8 w-8 place-items-center rounded-full border ' +
                          (markFor(prayerLog, today, slot.key) === 'missed'
                            ? 'border-danger bg-danger text-white'
                            : 'border-line text-muted')
                        }
                      >
                        <Icon name="close" size={13} />
                      </button>
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card className="p-0">
        <div className="flex items-center justify-between px-4 pb-1 pt-3.5">
          <h2 className="text-[13.5px] font-semibold">متتبع الصلوات</h2>
          <Link to="/stats" className="-my-2 inline-flex min-h-[44px] items-center px-1 text-[12px] text-accent">
            الإحصائيات
          </Link>
        </div>
        <div className="px-4 pb-3.5 pt-2">
          <p className="text-[13px]">
            {todayScore.complete
              ? 'النهارده كامل، ربنا يتقبل'
              : `النهارده ${toArabicDigits(todayScore.prayed)} من ${toArabicDigits(5)} صلاة`}
          </p>
          <p className="mt-0.5 text-[11px] text-muted">
            سلسلة {toArabicDigits(streak)} يوم · آخر ٧ أيام {toArabicDigits(week.prayed)} من{' '}
            {toArabicDigits(week.days * 5)}
          </p>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-2.5">
        {HOME_PRIMARY.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="flex min-h-[74px] items-center gap-2.5 rounded-[18px] border border-line bg-card p-3 shadow-[var(--shadow-card)] active:scale-[0.99]"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] bg-accent-soft text-accent">
              <Icon name={item.icon} size={20} />
            </span>
            <span className="min-w-0">
              <span className="block text-[13.5px] font-semibold">{item.label}</span>
              <span className="block text-[10.5px] text-muted">{item.hint}</span>
            </span>
          </Link>
        ))}
      </div>

      <Card className="p-0">
        <div className="px-4 pb-1 pt-3.5">
          <h2 className="text-[13.5px] font-semibold">كل حاجة تانية</h2>
        </div>
        <ul className="divide-y divide-line">
          {HOME_MORE.map((item) => (
            <li key={item.to}>
              <Link to={item.to} className="flex min-h-[52px] items-center gap-3 px-4 py-2 active:bg-accent-soft/40">
                <Icon name={item.icon} size={17} className="shrink-0 text-accent" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-medium">{item.label}</span>
                  <span className="block text-[10.5px] text-muted">{item.hint}</span>
                </span>
                <Icon name="back" size={13} className="rotate-180 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      </Card>

      <p className="px-1 pb-2 text-center text-[11px] text-muted">
        طريقة الحساب: {method === 'egyptian' ? 'الهيئة المصرية العامة للمساحة' : 'حسب الإعدادات'}
      </p>

      {pickerOpen && <CityPicker onClose={() => setPickerOpen(false)} />}
      {shareOverlay}
    </div>
  );
}
