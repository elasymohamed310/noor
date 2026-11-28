import { hijriNumbers, HIJRI_MONTHS } from './hijri';

export interface Occasion {
  id: string;
  name: string;
  month: number;
  day: number;
  note?: string;
  /** scholars differ on the status of this occasion; shown with a label, the date is still listed */
  disputed?: boolean;
}

export const OCCASIONS: Occasion[] = [
  { id: 'new-year', name: 'رأس السنة الهجرية', month: 1, day: 1 },
  { id: 'ashura', name: 'يوم عاشوراء', month: 1, day: 10, note: 'صيام' },
  { id: 'mawlid', name: 'المولد النبوي', month: 3, day: 12, disputed: true },
  { id: 'isra', name: 'الإسراء والمعراج', month: 7, day: 27, disputed: true },
  { id: 'mid-shaban', name: 'ليلة النصف من شعبان', month: 8, day: 15, disputed: true },
  { id: 'ramadan', name: 'أول رمضان', month: 9, day: 1 },
  { id: 'qadr', name: 'ليلة القدر (المرجّحة)', month: 9, day: 27, disputed: true },
  { id: 'fitr', name: 'عيد الفطر', month: 10, day: 1 },
  { id: 'arafah', name: 'يوم عرفة', month: 12, day: 9, note: 'صيام لغير الحاج' },
  { id: 'adha', name: 'عيد الأضحى', month: 12, day: 10 },
];

export interface OccasionHit extends Occasion {
  date: Date;
  hijriLabel: string;
  daysAway: number;
}

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** Next occurrences of each occasion within `horizonDays`, sorted by date. */
export function upcomingOccasions(from: Date, offsetDays = 0, horizonDays = 420): OccasionHit[] {
  const base = startOfDay(from);
  const hits: OccasionHit[] = [];
  for (let i = 0; i <= horizonDays; i++) {
    const date = new Date(base);
    date.setDate(date.getDate() + i);
    const h = hijriNumbers(date, offsetDays);
    for (const occasion of OCCASIONS) {
      if (h.day === occasion.day && h.month === occasion.month) {
        hits.push({
          ...occasion,
          date,
          hijriLabel: `${occasion.day} ${HIJRI_MONTHS[occasion.month - 1]} ${h.year} هـ`,
          daysAway: i,
        });
      }
    }
  }
  return hits.sort((a, b) => a.date.getTime() - b.date.getTime());
}

/** Occasions that fall inside one Gregorian month. */
export function occasionsInMonth(
  year: number,
  month: number,
  offsetDays = 0,
): OccasionHit[] {
  const days = new Date(year, month + 1, 0).getDate();
  const base = new Date(year, month, 1);
  const hits: OccasionHit[] = [];
  for (let i = 0; i < days; i++) {
    const date = new Date(year, month, i + 1);
    const h = hijriNumbers(date, offsetDays);
    for (const occasion of OCCASIONS) {
      if (h.day === occasion.day && h.month === occasion.month) {
        hits.push({
          ...occasion,
          date,
          hijriLabel: `${occasion.day} ${HIJRI_MONTHS[occasion.month - 1]} ${h.year} هـ`,
          daysAway: Math.round((startOfDay(date).getTime() - startOfDay(base).getTime()) / 86400000) + 1,
        });
      }
    }
  }
  return hits;
}

/** Next Monday/Thursday fast, or the white days (13-15) of the current hijri month. */
export function nextFastingDays(from: Date, offsetDays = 0) {
  const base = startOfDay(from);
  const result: { label: string; date: Date }[] = [];
  for (let i = 0; i < 30 && result.length < 2; i++) {
    const date = new Date(base);
    date.setDate(date.getDate() + i);
    const weekday = date.getDay();
    if (weekday === 1 || weekday === 4) {
      result.push({ label: weekday === 1 ? 'صيام الاثنين' : 'صيام الخميس', date });
    }
  }
  const whiteDays: { label: string; date: Date }[] = [];
  for (let i = 0; i < 60 && whiteDays.length < 3; i++) {
    const date = new Date(base);
    date.setDate(date.getDate() + i);
    const h = hijriNumbers(date, offsetDays);
    if (h.day === 13 || h.day === 14 || h.day === 15) {
      whiteDays.push({ label: `الأيام البيض (${h.day})`, date });
    }
  }
  return { weekdays: result, whiteDays };
}

export const DISPUTED_LABEL = 'مختلف فيها';
