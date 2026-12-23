import { describe, expect, it } from 'vitest';
import { nextWidgetPrayer, widgetClock, widgetCountdown, widgetDigits, widgetSchedule, WIDGET_DAYS } from './prayerWidget';
import type { City } from '../types';

const cairo: City = { name: 'القاهرة', lat: 30.0444, lng: 31.2357 };
const opts = { method: 'egyptian', madhab: 'shafi' as const };

describe('prayer widget schedule', () => {
  const now = new Date(2026, 11, 23, 6, 0, 0);
  const schedule = widgetSchedule(now, cairo, opts);

  it('covers a week of the five prayers, soonest first', () => {
    expect(schedule).toHaveLength(WIDGET_DAYS * 5);
    for (let i = 1; i < schedule.length; i++) expect(schedule[i].t).toBeGreaterThan(schedule[i - 1].t);
    expect(new Set(schedule.map((p) => p.k)).size).toBe(5);
    expect(schedule.every((p) => p.l.length > 0)).toBe(true);
  });

  it('starts on the same day and never includes a past time as the next one', () => {
    const next = nextWidgetPrayer(schedule, now)!;
    expect(next.t).toBeGreaterThan(now.getTime());
    const day = new Date(next.t);
    expect(day.getDate()).toBe(23);
  });

  it('returns null once the cached week is over, instead of an old time', () => {
    const later = new Date(schedule[schedule.length - 1].t + 60000);
    expect(nextWidgetPrayer(schedule, later)).toBeNull();
  });

  it('rolls over to the following prayer as time passes', () => {
    const first = nextWidgetPrayer(schedule, now)!;
    const after = nextWidgetPrayer(schedule, new Date(first.t + 1000))!;
    expect(after.t).toBeGreaterThan(first.t);
    expect(after.k).not.toBe(first.k);
  });

  it('prints Arabic-Indic digits and a readable countdown', () => {
    expect(widgetDigits('12:05')).toBe('١٢:٠٥');
    expect(widgetCountdown(0)).toBe('دلوقتي');
    expect(widgetCountdown(5 * 60000)).toBe('باقي ٥ د');
    expect(widgetCountdown((2 * 60 + 5) * 60000)).toBe('باقي ٢ س ٥ د');
    expect(widgetClock(new Date(2026, 11, 23, 15, 42, 30).getTime())).toBe('١٥:٤٢');
  });

  it('serialises to the shape the native widget reads', () => {
    const payload = JSON.parse(JSON.stringify(schedule.slice(0, 2)));
    expect(payload[0]).toEqual({
      k: expect.any(String),
      l: expect.any(String),
      t: expect.any(Number),
    });
  });
});
