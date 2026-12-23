// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { City } from '../types';

const cairo: City = { name: 'القاهرة', lat: 30.0444, lng: 31.2357 };
const opts = { method: 'egyptian', madhab: 'shafi' as const, adjustments: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } };

// ---- fake Capacitor plugin ----
const state = {
  pending: [] as { id: number }[],
  calls: [] as string[],
  scheduled: [] as any[],
  exact: 'granted' as 'granted' | 'denied' | 'throw',
  display: 'granted',
  scheduleFails: false,
  inFlight: 0,
  maxInFlight: 0,
  delayMs: 0,
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const track = async <T,>(name: string, fn: () => T | Promise<T>) => {
  state.calls.push(name);
  state.inFlight++;
  state.maxInFlight = Math.max(state.maxInFlight, state.inFlight);
  if (state.delayMs) await sleep(state.delayMs);
  try {
    return await fn();
  } finally {
    state.inFlight--;
  }
};
const plugin = {
  getPending: () => track('getPending', () => ({ notifications: [...state.pending] })),
  cancel: ({ notifications }: { notifications: { id: number }[] }) =>
    track('cancel:' + notifications.map((n) => n.id).sort((a, b) => a - b).join(','), () => {
      const gone = new Set(notifications.map((n) => n.id));
      state.pending = state.pending.filter((p) => !gone.has(p.id));
    }),
  schedule: ({ notifications }: { notifications: any[] }) =>
    track('schedule', () => {
      if (state.scheduleFails) throw new Error('schedule failed');
      state.scheduled.push(...notifications);
      for (const n of notifications) if (!state.pending.some((p) => p.id === n.id)) state.pending.push({ id: n.id });
      return { notifications: notifications.map((n) => ({ id: n.id })) };
    }),
  checkPermissions: async () => ({ display: state.display }),
  requestPermissions: async () => ({ display: state.display }),
  checkExactNotificationSetting: async () => {
    if (state.exact === 'throw') throw new Error('unavailable');
    return { exact_alarm: state.exact };
  },
  changeExactNotificationSetting: vi.fn(async () => ({ exact_alarm: 'granted' })),
  createChannel: async () => undefined,
};
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: plugin }));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true } }));

const load = () => import('./notifications');
const on = { ...{ enabled: true, adhanSound: true, adhkar: true }, prayers: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true } };

beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
  Object.assign(state, { pending: [], calls: [], scheduled: [], exact: 'granted', display: 'granted', scheduleFails: false, inFlight: 0, maxInFlight: 0, delayMs: 0 });
  plugin.changeExactNotificationSetting.mockClear();
});

describe('buildSchedule horizon', () => {
  it('plans 30 days with unique ids in range, all future, exact flag per kind', async () => {
    const { buildSchedule, DAYS_AHEAD, ID_STRIDE } = await load();
    expect(DAYS_AHEAD).toBe(30);
    const now = new Date('2026-11-28T10:00:00Z');
    const plan = buildSchedule(now, cairo, opts, on);
    expect(new Set(plan.map((n) => n.id)).size).toBe(plan.length);
    expect(plan.every((n) => n.at > now && n.id > 0 && n.id < DAYS_AHEAD * ID_STRIDE)).toBe(true);
    expect(plan.filter((n) => n.exact).every((n) => n.title.startsWith('حان'))).toBe(true);
    expect(plan.filter((n) => !n.exact).every((n) => n.title.startsWith('أذكار'))).toBe(true);
  });
  it('keeps the 5 prayers and the 2 dhikr reminders every day across the Cairo clock changes', async () => {
    const { buildSchedule, ID_STRIDE, DAYS_AHEAD } = await load();
    const { DHIKR_DAYS_AHEAD } = await import('./dhikrReminders');
    for (const start of ['2026-04-20T00:00:00Z', '2026-10-20T00:00:00Z']) {
      const plan = buildSchedule(new Date(start), cairo, opts, on);
      const perDay = new Map<number, number>();
      plan.forEach((n) => {
        const day = Math.floor(n.id / ID_STRIDE);
        perDay.set(day, (perDay.get(day) ?? 0) + 1);
      });
      // every full future day inside the dhikr window has all 7 (day 0 may be partly past)
      for (let d = 1; d < DHIKR_DAYS_AHEAD; d++) expect(perDay.get(d)).toBe(7);
      // past the dhikr window only the prayers remain
      for (let d = DHIKR_DAYS_AHEAD; d < DAYS_AHEAD; d++) expect(perDay.get(d)).toBe(5);
    }
  });

  it('stays inside Android\'s per-app alarm budget even with every dhikr reminder on', async () => {
    const { buildSchedule } = await load();
    const { DEFAULT_DHIKR_REMINDERS, DHIKR_REMINDER_ORDER } = await import('./dhikrReminders');
    const all: Record<string, { enabled: boolean; anchor: string; offset: number; time: string }> = {};
    for (const id of DHIKR_REMINDER_ORDER) all[id] = { ...DEFAULT_DHIKR_REMINDERS[id], enabled: true };
    const plan = buildSchedule(
      new Date('2026-11-28T10:00:00Z'),
      cairo,
      opts,
      { ...on, dhikrReminders: all, khatma: { enabled: true, time: '21:00' } } as never,
    );
    // Android keeps roughly 500 pending alarms per app; stay well under it
    expect(plan.length).toBeLessThan(400);
  });
});

describe('diffPlan', () => {
  it('skips unchanged pending items, schedules new/changed, lists stale but not the test id', async () => {
    const { diffPlan, planSignature, TEST_NOTIFICATION_ID } = await load();
    const mk = (id: number, t: number, exact = true) => ({
      id,
      at: new Date(t),
      title: 't',
      body: 'b',
      channelId: 'c',
      exact,
      dest: { dest: 'home' as const },
    });
    const plan = [mk(1, 1000), mk(2, 2000), mk(3, 3000)];
    const sigs: Record<string, string> = { '1': planSignature(plan[0], true), '2': planSignature(mk(2, 1999), true) };
    const r = diffPlan(plan, new Set([1, 2, 9, TEST_NOTIFICATION_ID]), sigs, true);
    expect(r.toSchedule.map((n) => n.id)).toEqual([2, 3]); // 2 changed time, 3 new
    expect(r.staleIds).toEqual([9]);
  });
  it('a change in exactness re-schedules the item', async () => {
    const { diffPlan, planSignature } = await load();
    const n = { id: 1, at: new Date(1000), title: 't', body: 'b', channelId: 'c', exact: true, dest: { dest: 'home' as const } };
    const r = diffPlan([n], new Set([1]), { '1': planSignature(n, false) }, true);
    expect(r.toSchedule).toHaveLength(1);
  });
});

describe('syncNotifications', () => {
  it('schedules before it cancels, and cancels only stale ids', async () => {
    const { syncNotifications } = await load();
    state.pending = [{ id: 998 }, { id: 999 }, { id: 900001 }];
    await syncNotifications(cairo, opts, on);
    const order = state.calls.filter((c) => c === 'schedule' || c.startsWith('cancel'));
    expect(order[0]).toBe('schedule');
    expect(order[1]).toBe('cancel:998,999');
    expect(state.pending.some((p) => p.id === 900001)).toBe(true);
  });
  it('keeps the old schedule when scheduling fails and records the error', async () => {
    const { syncNotifications, readSyncStatus } = await load();
    state.pending = [{ id: 5 }];
    state.scheduleFails = true;
    await expect(syncNotifications(cairo, opts, on)).rejects.toThrow('schedule failed');
    expect(state.calls.some((c) => c.startsWith('cancel'))).toBe(false);
    expect(state.pending).toEqual([{ id: 5 }]);
    expect(readSyncStatus().lastSyncError).toBe('schedule failed');
  });
  it('a second sync with the same plan schedules nothing new', async () => {
    const { syncNotifications } = await load();
    await syncNotifications(cairo, opts, on);
    const first = state.scheduled.length;
    expect(first).toBeGreaterThan(30 * 5 - 10);
    await syncNotifications(cairo, opts, on);
    expect(state.scheduled.length).toBe(first);
  });
  it('exact alarms granted: prayers exact, adhkar inexact', async () => {
    const { syncNotifications } = await load();
    await syncNotifications(cairo, opts, on);
    expect(state.scheduled.filter((n) => n.title.startsWith('حان')).every((n) => n.isExactNotification === true)).toBe(true);
    expect(state.scheduled.filter((n) => n.title.startsWith('أذكار')).every((n) => n.isExactNotification === false)).toBe(true);
  });
  it('exact denied or unknown: everything inexact and the settings screen is never opened', async () => {
    for (const mode of ['denied', 'throw'] as const) {
      vi.resetModules();
      state.exact = mode;
      state.scheduled = [];
      state.pending = [];
      const { syncNotifications, readSyncStatus } = await load();
      await syncNotifications(cairo, opts, on);
      expect(state.scheduled.length).toBeGreaterThan(0);
      expect(state.scheduled.every((n) => n.isExactNotification === false)).toBe(true);
      expect(plugin.changeExactNotificationSetting).not.toHaveBeenCalled();
      expect(readSyncStatus().exact).toBe(mode === 'denied' ? 'denied' : 'unknown');
    }
  });
  it('notification permission missing: no cancel, no schedule, error recorded', async () => {
    const { syncNotifications, readSyncStatus } = await load();
    state.display = 'denied';
    state.pending = [{ id: 5 }];
    await expect(syncNotifications(cairo, opts, on)).rejects.toThrow();
    expect(state.calls.some((c) => c === 'schedule' || c.startsWith('cancel'))).toBe(false);
    expect(readSyncStatus().lastSyncError).toBe('notification-permission-not-granted');
  });
  it('turning notifications off cancels everything except the test notification', async () => {
    const { syncNotifications } = await load();
    state.pending = [{ id: 1 }, { id: 2 }, { id: 900001 }];
    await syncNotifications(cairo, opts, { ...on, enabled: false });
    expect(state.pending).toEqual([{ id: 900001 }]);
  });
  it('overlapping calls never run at the same time and collapse into one follow-up', async () => {
    const { syncNotifications } = await load();
    state.delayMs = 5;
    const a = syncNotifications(cairo, opts, on);
    const b = syncNotifications(cairo, opts, { ...on, adhkar: false });
    const c = syncNotifications(cairo, opts, { ...on, adhkar: false, adhanSound: false });
    await Promise.all([a, b, c]);
    expect(state.maxInFlight).toBe(1);
    expect(state.calls.filter((x) => x === 'getPending')).toHaveLength(2); // first run + one collapsed follow-up
  });
});

describe('deep links', () => {
  it('hands every scheduled notification its destination in extra', async () => {
    const { syncNotifications } = await load();
    await syncNotifications(cairo, opts, on);
    expect(state.scheduled.length).toBeGreaterThan(0);
    expect(state.scheduled.every((n) => typeof n.extra === 'object' && typeof n.extra.dest === 'string')).toBe(true);
    // a prayer opens the home screen, a dhikr reminder its own section
    expect(state.scheduled.find((n) => n.title.startsWith('حان'))?.extra).toEqual({ dest: 'home' });
    expect(state.scheduled.find((n) => n.title === 'أذكار الصباح')?.extra).toEqual({
      dest: 'adhkar',
      sectionIndex: 0,
    });
  });

  it('re-schedules an item whose destination changed', async () => {
    const { diffPlan, planSignature } = await load();
    const base = { id: 21, at: new Date(1000), title: 't', body: 'b', channelId: 'c', exact: true };
    const signatures = { '21': planSignature({ ...base, dest: { dest: 'home' } }, true) };
    const r = diffPlan([{ ...base, dest: { dest: 'calendar' } }], new Set([21]), signatures, true);
    expect(r.toSchedule).toHaveLength(1);
    expect(r.staleIds).toEqual([]);
  });

  it('a changed hijri offset replaces the fasting reminders instead of adding a second set', async () => {
    const { syncNotifications, buildSchedule, ID_STRIDE, FASTING_SLOT, DAYS_AHEAD } = await load();
    const withFasting = {
      ...on,
      fasting: { whiteDays: true, weekdays: true, anchor: 'fajr' as const, offset: 30, time: '05:30' },
    };
    await syncNotifications(cairo, opts, withFasting, 0);
    await syncNotifications(cairo, opts, withFasting, 1);
    const expected = new Set(
      buildSchedule(new Date(), cairo, opts, withFasting, DAYS_AHEAD, 1)
        .filter((n) => n.id % ID_STRIDE === FASTING_SLOT.white)
        .map((n) => n.id),
    );
    const pending = new Set(
      state.pending.filter((p) => p.id % ID_STRIDE === FASTING_SLOT.white).map((p) => p.id),
    );
    expect([...pending].sort((a, b) => a - b)).toEqual([...expected].sort((a, b) => a - b));
    // and nothing is pending twice
    expect(new Set(state.pending.map((p) => p.id)).size).toBe(state.pending.length);
  });
});

describe('coverage and test notification', () => {
  it('records how far the schedule reaches', async () => {
    const { syncNotifications, readSyncStatus, daysOfCoverage } = await load();
    await syncNotifications(cairo, opts, on);
    const st = readSyncStatus();
    expect(st.count).toBeGreaterThan(0);
    expect(daysOfCoverage(st)).toBeGreaterThanOrEqual(28);
    expect(daysOfCoverage({ ...st, scheduledUntil: 0 })).toBe(0);
  });
  it('test notification uses id 900001, the adhan channel, 15 s ahead, and survives a re-plan', async () => {
    const { sendTestNotification, syncNotifications, CHANNEL_ADHAN } = await load();
    const before = Date.now();
    const r = await sendTestNotification(on);
    expect(r.ok).toBe(true);
    const t = state.scheduled.find((n) => n.id === 900001);
    expect(t.channelId).toBe(CHANNEL_ADHAN);
    expect(t.schedule.at.getTime() - before).toBeGreaterThanOrEqual(14000);
    await syncNotifications(cairo, opts, on);
    expect(state.pending.some((p) => p.id === 900001)).toBe(true);
  });
  it('test notification reports a denied permission', async () => {
    const { sendTestNotification } = await load();
    state.display = 'denied';
    expect(await sendTestNotification(on)).toEqual({ ok: false, reason: 'denied' });
  });
});
