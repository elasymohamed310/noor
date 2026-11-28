import { describe, expect, it } from 'vitest';
import { buildSchedule, DAYS_AHEAD, DEFAULT_NOTIF, CHANNEL_ADHAN, CHANNEL_PRAYER } from './notifications';

const cairo = { name: 'القاهرة', lat: 30.0444, lng: 31.2357 };
const now = new Date(2026, 10, 28, 15, 0, 0);

describe('notification schedule', () => {
  it('is empty when disabled', () => {
    expect(buildSchedule(now, cairo, {}, DEFAULT_NOTIF)).toEqual([]);
  });
  it('plans only future notifications with unique ids', () => {
    const plan = buildSchedule(now, cairo, {}, { ...DEFAULT_NOTIF, enabled: true });
    expect(plan.every((n) => n.at > now)).toBe(true);
    expect(new Set(plan.map((n) => n.id)).size).toBe(plan.length);
    expect(plan.length).toBeGreaterThan(DAYS_AHEAD * 5);
    expect(plan.some((n) => n.title.includes('العصر') && n.channelId === CHANNEL_ADHAN)).toBe(true);
  });
  it('respects per-prayer toggles and sound choice', () => {
    const plan = buildSchedule(now, cairo, {}, {
      enabled: true,
      adhanSound: false,
      adhkar: false,
      prayers: { fajr: false, dhuhr: true, asr: false, maghrib: false, isha: false },
    });
    expect(plan.every((n) => n.title.includes('الظهر') && n.channelId === CHANNEL_PRAYER)).toBe(true);
    expect(plan.length).toBe(DAYS_AHEAD - 1); // today's dhuhr (12:xx) already passed at 15:00
  });
});
