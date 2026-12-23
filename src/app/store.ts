import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { City, PrayerKey, ThemeMode } from '../types';
import { DEFAULT_RECITER } from '../lib/reciters';
import { DEFAULT_NOTIF, type NotifSettings } from '../lib/notifications';
import { EMPTY_PRAYER_LOG, setMark, type PrayerLog } from '../lib/prayerLog';
import {
  EMPTY_HIFZ,
  markMemorised,
  markReviewed,
  toggleHiddenAyah,
  toggleHiddenWord,
  type HifzPlan,
  type HifzState,
} from '../lib/hifz';
import { dateKey } from '../lib/dayKey';
import { STORE_KEY, STORE_VERSION, migrateState } from '../lib/migrate';

type Adjustments = Record<PrayerKey, number>;

const NO_ADJUSTMENTS: Adjustments = {
  fajr: 0,
  sunrise: 0,
  dhuhr: 0,
  asr: 0,
  maghrib: 0,
  isha: 0,
};

export interface CustomDhikr {
  id: string;
  text: string;
  count: number;
}

interface TasbihState {
  count: number;
  total: number;
  target: number;
  day: string;
}

export interface Khatma {
  startedAt: string;
  targetDays: number;
  read: number[];
  log: Record<string, number>;
  completed: number;
}

interface SettingsState {
  mushafPage: number;
  /** true once the first-run screen is finished or skipped */
  onboarded: boolean;
  setOnboarded: (done: boolean) => void;
  notif: NotifSettings;
  setNotif: (patch: Partial<NotifSettings>) => void;
  khatma: Khatma | null;
  setMushafPage: (page: number) => void;
  startKhatma: (targetDays: number) => void;
  setKhatmaDays: (targetDays: number) => void;
  markPageRead: (page: number) => void;
  markPagesRead: (pages: number[]) => void;
  unmarkPageRead: (page: number) => void;
  finishKhatma: () => void;
  stopKhatma: () => void;
  theme: ThemeMode;
  city: City;
  fontPx: number;
  mushafFontPx: number;
  method: string;
  madhab: 'shafi' | 'hanafi';
  hijriOffset: number;
  adjustments: Adjustments;
  lastRead: { surah: number; ayah: number; name?: string } | null;
  bookmarks: { surah: number; ayah: number; at: number }[];
  adhkarDay: string;
  adhkarProgress: Record<string, number>;
  adhkarRulings: boolean;
  setAdhkarRulings: (on: boolean) => void;
  favorites: string[];
  /** prayer tracker: day key -> prayer -> prayed/missed; empty on a fresh install */
  prayerLog: PrayerLog;
  /** وضع الحفظ: the memorisation plan, its progress, and what is hidden in the mushaf */
  hifz: HifzState;
  startHifzPlan: (plan: HifzPlan) => void;
  stopHifzPlan: () => void;
  markHifzMemorised: (surah: number, ayah: number, day: string) => void;
  markHifzReviewed: (surah: number, ayah: number, day: string) => void;
  toggleHifzWord: (surah: number, ayah: number, word: number) => void;
  toggleHifzAyah: (surah: number, ayah: number) => void;
  setHifzHideMode: (on: boolean) => void;
  markPrayer: (day: string, prayer: PrayerKey, mark: 'prayed' | 'missed') => void;
  custom: CustomDhikr[];
  tasbih: TasbihState;
  reciter: string;
  repeat: number;
  downloaded: Record<string, number>;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setCity: (city: City) => void;
  setFontPx: (px: number) => void;
  setMushafFontPx: (px: number) => void;
  setMethod: (method: string) => void;
  setMadhab: (madhab: 'shafi' | 'hanafi') => void;
  setHijriOffset: (offset: number) => void;
  setAdjustment: (key: PrayerKey, minutes: number) => void;
  resetAdjustments: () => void;
  setLastRead: (pos: { surah: number; ayah: number; name?: string } | null) => void;
  toggleBookmark: (pos: { surah: number; ayah: number }) => void;
  countDhikr: (id: string) => void;
  resetDhikr: (id: string) => void;
  toggleFavorite: (id: string) => void;
  addCustom: (text: string, count: number) => void;
  removeCustom: (id: string) => void;
  countTasbih: () => void;
  resetTasbih: () => void;
  setTasbihTarget: (target: number) => void;
  setReciter: (reciter: string) => void;
  setRepeat: (repeat: number) => void;
  markDownloaded: (key: string, ayahs: number) => void;
  clearDownloaded: (key: string) => void;
  setDownloaded: (downloaded: Record<string, number>) => void;
  restore: (state: Record<string, unknown>) => void;
}

export const DEFAULT_CITY: City = { name: 'القاهرة', lat: 30.0444, lng: 31.2357 };

/** Local calendar day, "YYYY-MM-DD". Optional date makes it testable. */
export const todayKey = (date?: Date) => dateKey(date);

/**
 * Every persisted field with its default, in one place: the store starts from
 * it, and migrateState() fills anything an old backup does not mention.
 */
export const DATA_DEFAULTS = {
  theme: 'auto' as ThemeMode,
  /** a fresh install starts on the three optional welcome steps */
  onboarded: false,
  city: DEFAULT_CITY,
  fontPx: 26,
  mushafFontPx: 21,
  method: 'egyptian',
  madhab: 'shafi' as 'shafi' | 'hanafi',
  hijriOffset: 0,
  adjustments: NO_ADJUSTMENTS,
  lastRead: null as { surah: number; ayah: number; name?: string } | null,
  bookmarks: [] as { surah: number; ayah: number; at: number }[],
  adhkarDay: todayKey(),
  adhkarProgress: {} as Record<string, number>,
  /** Show the short hadith status line under each unresolved dhikr. On by default. */
  adhkarRulings: true,
  favorites: [] as string[],
  prayerLog: EMPTY_PRAYER_LOG,
  hifz: EMPTY_HIFZ,
  custom: [] as CustomDhikr[],
  tasbih: { count: 0, total: 0, target: 33, day: todayKey() } as TasbihState,
  reciter: DEFAULT_RECITER,
  repeat: 1,
  downloaded: {} as Record<string, number>,
  mushafPage: 1,
  notif: DEFAULT_NOTIF,
  khatma: null as Khatma | null,
};

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...DATA_DEFAULTS,
      setNotif: (patch) => set((state) => ({ notif: { ...state.notif, ...patch } })),
      setAdhkarRulings: (adhkarRulings) => set({ adhkarRulings }),
      setMushafPage: (mushafPage) => set({ mushafPage }),
      setOnboarded: (onboarded) => set({ onboarded }),
      startKhatma: (targetDays) =>
        set({ khatma: { startedAt: todayKey(), targetDays, read: [], log: {}, completed: 0 } }),
      setKhatmaDays: (targetDays) =>
        set((state) => (state.khatma ? { khatma: { ...state.khatma, targetDays } } : {})),
      markPageRead: (page) =>
        set((state) => {
          const k = state.khatma;
          if (!k || k.read.includes(page)) return {};
          const day = todayKey();
          return {
            khatma: { ...k, read: [...k.read, page], log: { ...k.log, [day]: (k.log[day] ?? 0) + 1 } },
          };
        }),
      markPagesRead: (pages) =>
        set((state) => {
          const k = state.khatma;
          if (!k) return {};
          const done = new Set(k.read);
          const added = pages.filter((p) => !done.has(p));
          if (!added.length) return {};
          const day = todayKey();
          return {
            khatma: {
              ...k,
              read: [...k.read, ...added],
              log: { ...k.log, [day]: (k.log[day] ?? 0) + added.length },
            },
          };
        }),
      unmarkPageRead: (page) =>
        set((state) => {
          const k = state.khatma;
          if (!k || !k.read.includes(page)) return {};
          const day = todayKey();
          const log = { ...k.log };
          if (log[day]) log[day] = Math.max(0, log[day] - 1);
          return { khatma: { ...k, read: k.read.filter((p) => p !== page), log } };
        }),
      finishKhatma: () =>
        set((state) =>
          state.khatma
            ? {
                khatma: {
                  ...state.khatma,
                  startedAt: todayKey(),
                  read: [],
                  log: {},
                  completed: state.khatma.completed + 1,
                },
              }
            : {},
        ),
      stopKhatma: () => set({ khatma: null }),

      setTheme: (theme) => set({ theme }),
      toggleTheme: () => {
        const isDark = document.documentElement.dataset.theme === 'dark';
        set({ theme: isDark ? 'light' : 'dark' });
      },
      setCity: (city) => set({ city }),
      setFontPx: (fontPx) => set({ fontPx }),
      setMushafFontPx: (mushafFontPx) => set({ mushafFontPx }),
      setMethod: (method) => set({ method }),
      setMadhab: (madhab) => set({ madhab }),
      setHijriOffset: (hijriOffset) => set({ hijriOffset }),
      setAdjustment: (key, minutes) =>
        set((state) => ({ adjustments: { ...state.adjustments, [key]: minutes } })),
      resetAdjustments: () => set({ adjustments: NO_ADJUSTMENTS }),
      setLastRead: (lastRead) => set({ lastRead }),
      toggleBookmark: ({ surah, ayah }) =>
        set((state) => {
          const exists = state.bookmarks.some((b) => b.surah === surah && b.ayah === ayah);
          return {
            bookmarks: exists
              ? state.bookmarks.filter((b) => !(b.surah === surah && b.ayah === ayah))
              : [{ surah, ayah, at: Date.now() }, ...state.bookmarks],
          };
        }),

      countDhikr: (id) =>
        set((state) => {
          const day = todayKey();
          const progress = state.adhkarDay === day ? { ...state.adhkarProgress } : {};
          progress[id] = (progress[id] ?? 0) + 1;
          return { adhkarDay: day, adhkarProgress: progress };
        }),
      resetDhikr: (id) =>
        set((state) => {
          const progress = { ...state.adhkarProgress };
          delete progress[id];
          return { adhkarProgress: progress };
        }),
      startHifzPlan: (plan) => set((state) => ({ hifz: { ...state.hifz, plan } })),
      stopHifzPlan: () => set((state) => ({ hifz: { ...state.hifz, plan: null } })),
      markHifzMemorised: (surah, ayah, day) =>
        set((state) => ({ hifz: markMemorised(state.hifz, surah, ayah, day) })),
      markHifzReviewed: (surah, ayah, day) =>
        set((state) => ({ hifz: markReviewed(state.hifz, surah, ayah, day) })),
      toggleHifzWord: (surah, ayah, word) =>
        set((state) => ({ hifz: toggleHiddenWord(state.hifz, surah, ayah, word) })),
      toggleHifzAyah: (surah, ayah) =>
        set((state) => ({ hifz: toggleHiddenAyah(state.hifz, surah, ayah) })),
      setHifzHideMode: (on) => set((state) => ({ hifz: { ...state.hifz, hideMode: on } })),
      markPrayer: (day, prayer, mark) =>
        set((state) => ({ prayerLog: setMark(state.prayerLog, day, prayer, mark) })),
      toggleFavorite: (id) =>
        set((state) => ({
          favorites: state.favorites.includes(id)
            ? state.favorites.filter((f) => f !== id)
            : [id, ...state.favorites],
        })),
      addCustom: (text, count) =>
        set((state) => ({
          custom: [{ id: `c${Date.now()}`, text, count }, ...state.custom],
        })),
      removeCustom: (id) => set((state) => ({ custom: state.custom.filter((c) => c.id !== id) })),

      countTasbih: () =>
        set((state) => {
          const day = todayKey();
          const base = state.tasbih.day === day ? state.tasbih : { ...state.tasbih, count: 0, day };
          return {
            tasbih: { ...base, count: base.count + 1, total: base.total + 1, day },
          };
        }),
      resetTasbih: () => set((state) => ({ tasbih: { ...state.tasbih, count: 0 } })),
      setTasbihTarget: (target) => set((state) => ({ tasbih: { ...state.tasbih, target } })),
      setReciter: (reciter) => set({ reciter }),
      setRepeat: (repeat) => set({ repeat }),
      markDownloaded: (key, ayahs) =>
        set((state) => ({ downloaded: { ...state.downloaded, [key]: ayahs } })),
      clearDownloaded: (key) =>
        set((state) => {
          const next = { ...state.downloaded };
          delete next[key];
          return { downloaded: next };
        }),
      setDownloaded: (downloaded) => set({ downloaded }),
      /** Replaces the stored fields with a migrated backup (see lib/backup.ts). */
      restore: (state) => set(state as Partial<SettingsState>),
    }),
    {
      name: STORE_KEY,
      version: STORE_VERSION,
      // 4 -> 5: lastRead may carry the surah name. Older payloads are completed
      // from the defaults rather than reset.
      migrate: (persisted, version) => {
        const out = migrateState(
          persisted as Record<string, unknown>,
          version,
          DATA_DEFAULTS as unknown as Record<string, unknown>,
        );
        // an install that already chose a city is not a first run: don't show the welcome steps again
        const before = persisted as Record<string, unknown> | undefined;
        if (before && !('onboarded' in before) && before.city) out.onboarded = true;
        return out;
      },
    },
  ),
);
