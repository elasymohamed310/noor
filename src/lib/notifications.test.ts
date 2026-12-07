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

describe('khatma wird reminder', () => {
  it('is off until the user turns it on', () => {
    const plan = buildSchedule(now, cairo, {}, { ...DEFAULT_NOTIF, enabled: true });
    expect(plan.some((n) => n.title === 'ورد الختمة')).toBe(false);
  });
  it('fires once a day at the minute the user picked', () => {
    const plan = buildSchedule(now, cairo, {}, {
      ...DEFAULT_NOTIF,
      enabled: true,
      adhkar: false,
      khatma: { enabled: true, time: '21:15' },
    });
    const wird = plan.filter((n) => n.title === 'ورد الختمة');
    expect(wird.length).toBe(DAYS_AHEAD);
    expect(wird.every((n) => n.at.getHours() === 21 && n.at.getMinutes() === 15)).toBe(true);
    expect(new Set(wird.map((n) => n.id)).size).toBe(wird.length);
  });
  it('never lands in the same minute as the morning or evening adhkar reminder', () => {
    const adhkar = buildSchedule(now, cairo, {}, { ...DEFAULT_NOTIF, enabled: true });
    const evening = adhkar.find((n) => n.title === 'أذكار المساء')!;
    const hh = String(evening.at.getHours()).padStart(2, '0');
    const mm = String(evening.at.getMinutes()).padStart(2, '0');
    const plan = buildSchedule(now, cairo, {}, {
      ...DEFAULT_NOTIF,
      enabled: true,
      khatma: { enabled: true, time: `${hh}:${mm}` },
    });
    const clash = plan.filter((n) => n.at.getTime() === evening.at.getTime());
    expect(clash.length).toBe(1);
    expect(clash[0].title).toBe('أذكار المساء');
  });
});
