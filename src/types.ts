export type ThemeMode = 'light' | 'dark' | 'auto';

export interface City {
  name: string;
  lat: number;
  lng: number;
}

export interface Surah {
  n: number;
  name: string;
  type: string;
  ayahs: string[];
}

export interface QuranData {
  surahs: Surah[];
}

export interface AdhkarItem {
  x: string;
  r: number;
}

export interface AdhkarSection {
  t: string;
  items: AdhkarItem[];
  note?: string;
}

export type PrayerKey = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface PrayerSlot {
  key: PrayerKey;
  name: string;
  at: Date;
  isPrayer: boolean;
}

export interface TafsirEntryMap {
  [ayah: number]: string;
}

export interface SearchHit {
  surah: number;
  surahName: string;
  ayah: number;
  text: string;
  score: number;
}
