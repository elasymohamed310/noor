import { describe, expect, it } from 'vitest';
import { DATA_DEFAULTS, todayKey } from '../app/store';
import { applyBackup, buildBackup, readBackup } from './backup';
import { migrateState, STORE_KEY, STORE_VERSION } from './migrate';

const defaults = DATA_DEFAULTS as unknown as Record<string, unknown>;

const v4Payload = {
  theme: 'dark',
  city: { name: 'الإسكندرية', lat: 31.2, lng: 29.9 },
  khatma: { startedAt: '2026-12-01', targetDays: 30, read: [1, 2, 3], log: { '2026-12-01': 3 }, completed: 1 },
  lastRead: { surah: 2, ayah: 255 },
  bookmarks: [{ surah: 18, ayah: 10, at: 1765000000000 }],
  notif: { enabled: true, prayers: { fajr: false } },
  adjustments: { fajr: -2 },
  downloaded: { 'minshawi:1': 7, bad: 'x' },
};

describe('migrating an older payload', () => {
  it('keeps the data the user had', () => {
    const next = migrateState(v4Payload, 4, defaults);
    expect(next.theme).toBe('dark');
    expect(next.city).toEqual({ name: 'الإسكندرية', lat: 31.2, lng: 29.9 });
    expect(next.lastRead).toEqual({ surah: 2, ayah: 255 });
    expect(next.bookmarks).toEqual([{ surah: 18, ayah: 10, at: 1765000000000 }]);
    expect(next.khatma).toEqual({
      startedAt: '2026-12-01',
      targetDays: 30,
      read: [1, 2, 3],
      log: { '2026-12-01': 3 },
      completed: 1,
    });
  });

  it('fills the fields an old payload never had', () => {
    const next = migrateState(v4Payload, 4, defaults);
    expect(next.mushafPage).toBe(DATA_DEFAULTS.mushafPage);
    expect(next.favorites).toEqual([]);
    expect(next.tasbih).toEqual(DATA_DEFAULTS.tasbih);
    expect(next.adhkarDay).toBe(DATA_DEFAULTS.adhkarDay);
  });

  it('completes a partial settings object instead of dropping it', () => {
    const next = migrateState(v4Payload, 4, defaults) as unknown as {
      notif: { enabled: boolean; prayers: Record<string, boolean>; adhkar: boolean };
      adjustments: Record<string, number>;
    };
    expect(next.notif.enabled).toBe(true);
    expect(next.notif.prayers.fajr).toBe(false);
    expect(next.notif.prayers.isha).toBe(true);
    expect(next.notif.adhkar).toBe(DATA_DEFAULTS.notif.adhkar);
    expect(next.adjustments.fajr).toBe(-2);
    expect(next.adjustments.isha).toBe(0);
  });

  it('drops values of the wrong type', () => {
    const next = migrateState(
      { ...v4Payload, bookmarks: [{ surah: 'x' }], favorites: [1, 'a'], downloaded: { bad: 'x' } },
      4,
      defaults,
    );
    expect(next.bookmarks).toEqual([]);
    expect(next.favorites).toEqual(['a']);
    expect(next.downloaded).toEqual({});
  });

  it('starts from the defaults when there is no usable payload', () => {
    expect(migrateState(null, 4, defaults)).toEqual(defaults);
    expect(migrateState('nonsense', 4, defaults)).toEqual(defaults);
    expect(migrateState(v4Payload, 0, defaults)).toEqual(defaults);
  });
});

describe('backup file', () => {
  it('round-trips the settings', () => {
    const read = readBackup(buildBackup(v4Payload));
    expect(read.ok).toBe(true);
    if (!read.ok) return;
    expect(read.version).toBe(STORE_VERSION);
    const restored = applyBackup(read, defaults);
    expect(restored.lastRead).toEqual({ surah: 2, ayah: 255 });
    expect(restored.khatma).toEqual(v4Payload.khatma);
  });

  it('is labelled with the app and the storage key', () => {
    const file = JSON.parse(buildBackup({}, new Date('2026-12-07T00:00:00Z')));
    expect(file.app).toBe('noor');
    expect(file.key).toBe(STORE_KEY);
    expect(file.exportedAt).toBe('2026-12-07T00:00:00.000Z');
  });

  it('reads a raw Zustand payload too', () => {
    const read = readBackup(JSON.stringify({ state: v4Payload, version: 4 }));
    expect(read.ok).toBe(true);
    if (read.ok) expect(read.state).toEqual(v4Payload);
  });

  it('refuses files that are not a Noor backup', () => {
    expect(readBackup('not json')).toEqual({ ok: false, error: 'الملف مش JSON صالح' });
    expect(readBackup('{}')).toEqual({ ok: false, error: 'الملف مفيهوش بيانات' });
    expect(readBackup(JSON.stringify({ app: 'other', state: {} })).ok).toBe(false);
    expect(readBackup(JSON.stringify({ app: 'noor', key: 'other', state: {} })).ok).toBe(false);
  });

  it('keeps current data the file does not mention', () => {
    const live: Record<string, unknown> = {
      ...defaults,
      lastRead: { surah: 36, ayah: 12, name: 'يس' },
      favorites: ['d1'],
    };
    const restored = applyBackup({ state: { theme: 'dark' }, version: STORE_VERSION }, live);
    expect(restored.theme).toBe('dark');
    expect(restored.lastRead).toEqual({ surah: 36, ayah: 12, name: 'يس' });
    expect(restored.favorites).toEqual(['d1']);
  });

  it('never writes a partial state into the store', () => {
    const restored = applyBackup({ state: v4Payload, version: 4 }, { ...defaults, lastRead: null });
    for (const key of Object.keys(defaults)) expect(key in restored).toBe(true);
  });

  it("keeps today's day keys as strings", () => {
    const restored = applyBackup({ state: {}, version: STORE_VERSION }, defaults);
    expect(typeof restored.adhkarDay).toBe('string');
    expect(restored.adhkarDay).toBe(todayKey());
  });
});
