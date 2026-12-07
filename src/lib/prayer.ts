import {
  CalculationMethod,
  Coordinates,
  Madhab,
  PrayerTimes,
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
}

function buildParams({ method = 'egyptian', madhab = 'shafi', adjustments = {} }: PrayerOptions) {
  const def = METHODS.find((m) => m.id === method) ?? METHODS[0];
  const params = def.build();
  params.madhab = madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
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
  const today = daySlots(now, city, options).filter((s) => s.isPrayer);
  const upcoming = today.find((s) => s.at.getTime() > now.getTime());
  if (upcoming) {
    return { slot: upcoming, tomorrow: false, remaining: upcoming.at.getTime() - now.getTime() };
  }
  const tomorrowDate = new Date(now);
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const fajr = daySlots(tomorrowDate, city, options).find((s) => s.key === 'fajr')!;
  return { slot: fajr, tomorrow: true, remaining: fajr.at.getTime() - now.getTime() };
}
