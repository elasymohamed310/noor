// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { streak } from '../features/khatma/KhatmaPage';
import { todayKey, useSettings } from './store';

const ORIGINAL_TZ = process.env.TZ;
const setCairoTime = (iso: string) => {
  process.env.TZ = 'Africa/Cairo';
  vi.setSystemTime(new Date(iso));
};

beforeEach(() => {
  vi.useFakeTimers();
  process.env.TZ = 'Africa/Cairo';
  localStorage.clear();
});
afterEach(() => {
  vi.useRealTimers();
  if (ORIGINAL_TZ === undefined) delete process.env.TZ;
  else process.env.TZ = ORIGINAL_TZ;
});

describe('todayKey', () => {
  it('uses the local day and accepts a date', () => {
    setCairoTime('2026-11-28T22:30:00Z'); // 00:30 Cairo, Nov 29
    expect(todayKey()).toBe('2026-11-29');
    expect(todayKey(new Date(2026, 0, 5, 12))).toBe('2026-01-05');
  });
});

describe('adhkar daily reset', () => {
  it('keeps progress before local midnight and resets after it, not at 02:00', () => {
    setCairoTime('2026-11-28T10:00:00Z');
    useSettings.setState({ adhkarDay: todayKey(), adhkarProgress: {} });
    useSettings.getState().countDhikr('a');
    useSettings.getState().countDhikr('a');
    setCairoTime('2026-11-28T21:30:00Z'); // 23:30 Cairo, same day
    useSettings.getState().countDhikr('a');
    expect(useSettings.getState().adhkarProgress.a).toBe(3);
    setCairoTime('2026-11-28T22:30:00Z'); // 00:30 Cairo, next day
    useSettings.getState().countDhikr('a');
    expect(useSettings.getState().adhkarDay).toBe('2026-11-29');
    expect(useSettings.getState().adhkarProgress.a).toBe(1);
  });
  it('does not reset at 01:30 on the same new day', () => {
    setCairoTime('2026-11-28T22:30:00Z');
    useSettings.setState({ adhkarDay: todayKey(), adhkarProgress: {} });
    useSettings.getState().countDhikr('a');
    setCairoTime('2026-11-28T23:30:00Z'); // 01:30 Cairo
    useSettings.getState().countDhikr('a');
    expect(useSettings.getState().adhkarProgress.a).toBe(2);
  });
});

describe('tasbih daily reset', () => {
  it('resets the day count at local midnight and keeps the total', () => {
    setCairoTime('2026-11-28T21:30:00Z');
    useSettings.setState({ tasbih: { count: 0, total: 100, target: 33, day: todayKey() } });
    useSettings.getState().countTasbih();
    expect(useSettings.getState().tasbih).toMatchObject({ count: 1, total: 101 });
    setCairoTime('2026-11-28T22:05:00Z'); // 00:05 Cairo
    useSettings.getState().countTasbih();
    expect(useSettings.getState().tasbih).toMatchObject({ count: 1, total: 102, day: '2026-11-29' });
    setCairoTime('2026-11-28T23:50:00Z'); // 01:50 Cairo, still same day
    useSettings.getState().countTasbih();
    expect(useSettings.getState().tasbih).toMatchObject({ count: 2, total: 103 });
  });
});

describe('khatma by local day', () => {
  it('logs pages under the local day and streak counts consecutive local days', () => {
    setCairoTime('2026-11-27T10:00:00Z');
    useSettings.getState().startKhatma(30);
    expect(useSettings.getState().khatma?.startedAt).toBe('2026-11-27');
    useSettings.getState().markPageRead(1);
    setCairoTime('2026-11-28T22:30:00Z'); // 00:30 Cairo Nov 29
    useSettings.getState().markPageRead(2);
    const k = useSettings.getState().khatma!;
    expect(k.log).toEqual({ '2026-11-27': 1, '2026-11-29': 1 });
    expect(streak(k.log, '2026-11-29')).toBe(1);
    setCairoTime('2026-11-28T10:00:00Z');
    useSettings.getState().markPageRead(3);
    expect(streak(useSettings.getState().khatma!.log, '2026-11-29')).toBe(3);
  });
  it('streak works over month, year and leap-day boundaries', () => {
    const log = { '2027-12-31': 1, '2028-01-01': 1, '2028-01-02': 2 };
    expect(streak(log, '2028-01-02')).toBe(3);
    expect(streak({ '2028-02-28': 1, '2028-02-29': 1, '2028-03-01': 1 }, '2028-03-01')).toBe(3);
    expect(streak({ '2026-11-30': 1, '2026-12-01': 1 }, '2026-12-02')).toBe(2);
  });
});

describe('persisted version-4 data', () => {
  const v4 = {
    state: {
      adhkarDay: '2026-11-28',
      adhkarProgress: { m1: 3, m2: 1 },
      tasbih: { count: 12, total: 480, target: 33, day: '2026-11-28' },
      khatma: {
        startedAt: '2026-11-01',
        targetDays: 30,
        read: [1, 2, 3, 40],
        log: { '2026-11-26': 2, '2026-11-27': 1, '2026-11-28': 1 },
        completed: 1,
      },
      bookmarks: [{ surah: 2, ayah: 255, at: 1 }],
      favorites: ['x'],
      city: { name: 'القاهرة', lat: 30.0444, lng: 31.2357 },
    },
    version: 4,
  };
  it('rehydrates without losing or changing any stored value', async () => {
    localStorage.setItem('noor-settings', JSON.stringify(v4));
    await useSettings.persist.rehydrate();
    const s = useSettings.getState();
    expect(s.adhkarProgress).toEqual({ m1: 3, m2: 1 });
    expect(s.tasbih).toMatchObject({ count: 12, total: 480 });
    expect(s.khatma).toEqual(v4.state.khatma);
    expect(s.bookmarks).toEqual(v4.state.bookmarks);
    expect(s.favorites).toEqual(['x']);
  });
  it('mixed old (UTC) and new (local) keys keep the streak and history', async () => {
    localStorage.setItem('noor-settings', JSON.stringify(v4));
    await useSettings.persist.rehydrate();
    setCairoTime('2026-11-28T22:30:00Z'); // 00:30 Cairo Nov 29
    useSettings.getState().markPageRead(5);
    const k = useSettings.getState().khatma!;
    expect(k.log['2026-11-26']).toBe(2);
    expect(k.log['2026-11-29']).toBe(1);
    expect(streak(k.log, todayKey())).toBe(4);
  });
  it('on upgrade night the old UTC adhkarDay differs once from the local key: counters reset, nothing else', async () => {
    localStorage.setItem('noor-settings', JSON.stringify(v4));
    await useSettings.persist.rehydrate();
    setCairoTime('2026-11-28T22:30:00Z'); // 00:30 Cairo; stored day is the old UTC day
    useSettings.getState().countDhikr('m1');
    expect(useSettings.getState().adhkarProgress).toEqual({ m1: 1 });
    expect(useSettings.getState().khatma?.completed).toBe(1);
  });
});
