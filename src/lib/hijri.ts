export interface HijriDate {
  day: string;
  month: string;
  year: string;
  text: string;
}

const formatter = new Intl.DateTimeFormat('ar-EG-u-ca-islamic-umalqura', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

/**
 * Hijri (Umm al-Qura) date with a manual day offset, so it can be matched to
 * Dar al-Ifta announcements.
 */
export function hijriDate(date: Date, offsetDays = 0): HijriDate {
  const shifted = new Date(date);
  shifted.setDate(shifted.getDate() + offsetDays);
  const parts = formatter.formatToParts(shifted);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const day = get('day');
  const month = get('month');
  const year = get('year').replace(/\s*هـ\s*$/, '');
  return { day, month, year, text: `${day} ${month} ${year} هـ` };
}

const weekdayFormatter = new Intl.DateTimeFormat('ar-EG', { weekday: 'long' });

export function weekdayName(date: Date): string {
  return weekdayFormatter.format(date);
}

const numericFormatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
  day: 'numeric',
  month: 'numeric',
  year: 'numeric',
});

/** Hijri day/month/year as numbers (Umm al-Qura), with the manual offset. */
export function hijriNumbers(date: Date, offsetDays = 0): { day: number; month: number; year: number } {
  const shifted = new Date(date);
  shifted.setDate(shifted.getDate() + offsetDays);
  const parts = numericFormatter.formatToParts(shifted);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return { day: get('day'), month: get('month'), year: get('year') };
}

export const HIJRI_MONTHS = [
  'محرم',
  'صفر',
  'ربيع الأول',
  'ربيع الآخر',
  'جمادى الأولى',
  'جمادى الآخرة',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذو القعدة',
  'ذو الحجة',
];
