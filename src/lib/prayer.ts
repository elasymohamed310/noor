import {
  CalculationMethod,
  Coordinates,
  Madhab,
  PrayerTimes,
  Rounding,
  type CalculationParameters,
} from 'adhan';
import type { City, PrayerKey, PrayerSlot } from '../types';

export interface MethodDef {
  id: string;
  name: string;
  build: () => CalculationParameters;
}

/** Calculation methods exposed in settings. Egyptian is the default. */
export const METHODS: MethodDef[] = [
  { id: 'egyptian', name: 'الهيئة المصرية العامة للمساحة', build: () => CalculationMethod.Egyptian() },
  { id: 'mwl', name: 'رابطة العالم الإسلامي', build: () => CalculationMethod.MuslimWorldLeague() },
  { id: 'ummAlQura', name: 'أم القرى (مكة)', build: () => CalculationMethod.UmmAlQura() },
  { id: 'karachi', name: 'جامعة العلوم الإسلامية بكراتشي', build: () => CalculationMethod.Karachi() },
  { id: 'dubai', name: 'دبي', build: () => CalculationMethod.Dubai() },
  { id: 'moonsighting', name: 'لجنة رؤية الهلال العالمية (Moonsighting)', build: () => CalculationMethod.MoonsightingCommittee() },
  { id: 'northAmerica', name: 'أمريكا الشمالية (ISNA)', build: () => CalculationMethod.NorthAmerica() },
  { id: 'kuwait', name: 'الكويت', build: () => CalculationMethod.Kuwait() },
  { id: 'qatar', name: 'قطر', build: () => CalculationMethod.Qatar() },
  { id: 'singapore', name: 'سنغافورة', build: () => CalculationMethod.Singapore() },
  { id: 'turkey', name: 'تركيا', build: () => CalculationMethod.Turkey() },
  { id: 'tehran', name: 'طهران', build: () => CalculationMethod.Tehran() },
];

export const PRAYER_LABELS: Record<PrayerKey, string> = {
  fajr: 'الفجر',
  sunrise: 'الشروق',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

export const PRAYER_ORDER: PrayerKey[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

export interface PrayerOptions {
  method?: string;
  madhab?: 'shafi' | 'hanafi';
  /** minutes to add per prayer, e.g. { fajr: 2, maghrib: -1 } */
  adjustments?: Partial<Record<PrayerKey, number>>;
  /**
   * How a computed time is cut down. 'up' (the default) rounds the display up to
   * the next minute, so a shown time is never earlier than the real one; 'none'
   * keeps the exact second, which is what notifications and the countdown use.
   */
  rounding?: 'up' | 'nearest' | 'none';
}

function buildParams({ method = 'egyptian', madhab = 'shafi', adjustments = {}, rounding = 'up' }: PrayerOptions) {
  const def = METHODS.find((m) => m.id === method) ?? METHODS[0];
  const params = def.build();
  params.madhab = madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  params.rounding =
    rounding === 'none' ? Rounding.None : rounding === 'nearest' ? Rounding.Nearest : Rounding.Up;
  params.adjustments = {
    fajr: adjustments.fajr ?? 0,
    sunrise: adjustments.sunrise ?? 0,
    dhuhr: adjustments.dhuhr ?? 0,
    asr: adjustments.asr ?? 0,
    maghrib: adjustments.maghrib ?? 0,
    isha: adjustments.isha ?? 0,
  };
  return params;
}

export function prayerTimesFor(date: Date, city: City, options: PrayerOptions = {}): PrayerTimes {
  return new PrayerTimes(new Coordinates(city.lat, city.lng), date, buildParams(options));
}

/** All six slots for one calendar day, in display order. */
export function daySlots(date: Date, city: City, options: PrayerOptions = {}): PrayerSlot[] {
  const pt = prayerTimesFor(date, city, options);
  return PRAYER_ORDER.map((key) => ({
    key,
    name: PRAYER_LABELS[key],
    at: pt[key],
    isPrayer: key !== 'sunrise',
  }));
}

export interface NextPrayer {
  slot: PrayerSlot;
  /** true when the next prayer is tomorrow's fajr */
  tomorrow: boolean;
  /** milliseconds left */
  remaining: number;
}

export function nextPrayer(now: Date, city: City, options: PrayerOptions = {}): NextPrayer {
  // The card shows the rounded-up minute but counts down to the exact second, so
  // the number on screen never promises a time that has not arrived yet.
  const exact = (date: Date) =>
    daySlots(date, city, { ...options, rounding: 'none' }).filter((s) => s.isPrayer);
  const shown = (date: Date) => daySlots(date, city, options).filter((s) => s.isPrayer);

  const exactToday = exact(now);
  const index = exactToday.findIndex((s) => s.at.getTime() > now.getTime());
  if (index >= 0) {
    return {
      slot: shown(now)[index],
      tomorrow: false,
      remaining: exactToday[index].at.getTime() - now.getTime(),
    };
  }
  const tomorrowDate = new Date(now);
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  return {
    slot: shown(tomorrowDate)[0],
    tomorrow: true,
    remaining: exact(tomorrowDate)[0].at.getTime() - now.getTime(),
  };
}
