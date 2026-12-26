// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { applyBackup, buildBackup, readBackup } from './backup';
import { DATA_DEFAULTS, useSettings } from '../app/store';
import { DEFAULT_NOTIF } from './notifications';
import { DEFAULT_DHIKR_REMINDERS } from './dhikrReminders';
import { STORE_VERSION } from './migrate';

/**
 * The release APK on his phone was built on 2026-12-07 from e3d0192, where the
 * store was at version 6. This is what such a phone exports: the same envelope,
 * the same keys, the same shapes. If this ever stops round-tripping, a user who
 * uninstalls and reinstalls loses months of khatma, adhkar and tasbih work.
 */
const OLD_STATE = {
  theme: 'dark',
  onboarded: true,
  city: { name: 'الإسكندرية', lat: 31.2001, lng: 29.9187 },
  fontPx: 30,
  mushafFontPx: 24,
  method: 'mwl',
  madhab: 'hanafi',
  hijriOffset: 1,
  adjustments: { fajr: 2, sunrise: 0, dhuhr: 0, asr: -1, maghrib: 3, isha: 0 },
  lastRead: { surah: 2, ayah: 255, name: 'البقرة' },
  bookmarks: [
    { surah: 18, ayah: 10, at: 1766000000000 },
    { surah: 36, ayah: 1, at: 1766100000000 },
  ],
  adhkarDay: '2026-12-20',
  adhkarProgress: { '0:0': 1, '0:5': 4, '1:3': 33, '2:1': 1 },
  adhkarRulings: false,
  favorites: ['0:5', '1:3'],
  custom: [{ id: 'c1766000000000', text: 'سبحان الله وبحمده عدد خلقه', count: 10 }],
  tasbih: { count: 33, total: 990, target: 100, day: '2026-12-20' },
  reciter: 'minshawi',
  repeat: 3,
  downloaded: { '1': 7, '36': 83 },
  mushafPage: 42,
  notif: {
    enabled: true,
    prayers: { fajr: true, dhuhr: true, asr: false, maghrib: true, isha: true },
    adhanSound: false,
    adhkar: true,
    khatma: { enabled: true, time: '21:15' },
  },
  khatma: {
    startedAt: '2026-12-01',
    targetDays: 30,
    read: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    log: { '2026-12-01': 3, '2026-12-02': 4, '2026-12-03': 3 },
    completed: 2,
  },
};

const OLD_FILE = {
  app: 'noor' as const,
  key: 'noor-settings',
  version: 6,
  exportedAt: '2026-12-20T18:00:00.000Z',
  state: OLD_STATE,
};

const importIt = () => {
  const read = readBackup(JSON.stringify(OLD_FILE));
  expect(read.ok).toBe(true);
  if (!read.ok) throw new Error('unreachable');
  return applyBackup(read, DATA_DEFAULTS as unknown as Record<string, unknown>);
};

describe('a backup from the release build (store v6) imported into today\'s code', () => {
  beforeEach(() => {
    localStorage.clear();
    useSettings.setState({ ...DATA_DEFAULTS });
  });

  it('reads the old file', () => {
    const read = readBackup(JSON.stringify(OLD_FILE));
    expect(read).toMatchObject({ ok: true, version: 6 });
  });

  it('keeps every value the old build stored, unchanged', () => {
    const out = importIt() as unknown as Record<string, unknown>;
    for (const [key, value] of Object.entries(OLD_STATE)) {
      // notif is merged key by key with the new defaults, checked on its own below
      if (key === 'notif') continue;
      expect(out[key], key).toEqual(value);
    }
    const notif = out.notif as Record<string, unknown>;
    for (const [key, value] of Object.entries(OLD_STATE.notif)) {
      expect(notif[key], `notif.${key}`).toEqual(value);
    }
  });

  it('keeps the khatma exactly: pages, per-day log and the completed count', () => {
    const out = importIt() as unknown as { khatma: typeof OLD_STATE.khatma };
    expect(out.khatma.read).toEqual(OLD_STATE.khatma.read);
    expect(out.khatma.read).toHaveLength(10);
    expect(out.khatma.log).toEqual(OLD_STATE.khatma.log);
    expect(out.khatma.completed).toBe(2);
    expect(out.khatma.startedAt).toBe('2026-12-01');
    expect(out.khatma.targetDays).toBe(30);
  });

  it('keeps the custom reminder the user had set', () => {
    const out = importIt() as unknown as { notif: typeof OLD_STATE.notif };
    expect(out.notif.khatma).toEqual({ enabled: true, time: '21:15' });
    expect(out.notif.prayers.asr).toBe(false);
    expect(out.notif.adhanSound).toBe(false);
  });

  it('fills the fields the new versions added, without disturbing the old ones', () => {
    const out = importIt() as unknown as Record<string, unknown>;
    // added in 7 and 8
    expect(out.prayerLog).toEqual({});
    const notif = out.notif as Record<string, unknown>;
    expect(notif.dhikrReminders).toEqual(DEFAULT_DHIKR_REMINDERS);
    expect(notif.prePrayer).toEqual((DEFAULT_NOTIF as unknown as Record<string, unknown>).prePrayer);
    expect(notif.fasting).toEqual((DEFAULT_NOTIF as unknown as Record<string, unknown>).fasting);
    // and the old values are still the old values
    expect((out.notif as typeof OLD_STATE.notif).khatma).toEqual({ enabled: true, time: '21:15' });
  });

  it('survives the real import path the settings screen uses (restore into the store)', () => {
    const migrated = importIt() as unknown as Record<string, unknown>;
    useSettings.getState().restore(migrated);
    const live = useSettings.getState();
    expect(live.khatma?.read).toEqual(OLD_STATE.khatma.read);
    expect(live.adhkarProgress).toEqual(OLD_STATE.adhkarProgress);
    expect(live.tasbih).toEqual(OLD_STATE.tasbih);
    expect(live.custom).toEqual(OLD_STATE.custom);
    expect(live.city).toEqual(OLD_STATE.city);
    expect(live.bookmarks).toEqual(OLD_STATE.bookmarks);
    expect(live.lastRead).toEqual(OLD_STATE.lastRead);
    expect(live.prayerLog).toEqual({});
    expect(live.notif.khatma).toEqual({ enabled: true, time: '21:15' });
  });

  it('writes the current version into a new export, so the file is not mistaken for an old one', () => {
    const text = buildBackup(OLD_STATE as unknown as Record<string, unknown>);
    expect(JSON.parse(text).version).toBe(STORE_VERSION);
  });

  it('is a one-way door: the new file carries fields the old build does not know', () => {
    const newState = importIt() as unknown as Record<string, unknown>;
    const oldKeys = new Set(Object.keys(OLD_STATE));
    const added = Object.keys(newState).filter((key) => !oldKeys.has(key));
    // prayerLog is the one whole field a v6 build would silently drop on import
    expect(added).toContain('prayerLog');
    expect(added).not.toContain('khatma');
    expect(added).not.toContain('adhkarProgress');
  });
});
