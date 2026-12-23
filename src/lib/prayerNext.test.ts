import { describe, expect, it } from 'vitest';
import { daySlots, nextPrayer } from './prayer';
import { countdown, toArabicDigits } from './format';
import { buildSchedule, DEFAULT_NOTIF, ID_STRIDE } from './notifications';
import type { City } from '../types';

type PrayerSlot = ReturnType<typeof daySlots>[number];

const cairo: City = { name: 'القاهرة', lat: 30.0444, lng: 31.2357 };

/** Every moment where "the next day" can be computed wrongly: just after midnight,
 *  half a minute before it, both 2026 daylight-saving switch nights, an ordinary
 *  evening and a summer noon. */
const MOMENTS: [string, Date][] = [
  ['an ordinary evening', new Date(2026, 11, 7, 22, 11, 0)],
  ['one second after midnight', new Date(2026, 11, 8, 0, 0, 1)],
  ['half a minute before midnight', new Date(2026, 11, 7, 23, 59, 30)],
  ['the night the clocks go forward', new Date(2026, 3, 23, 23, 30, 0)],
  ['the night the clocks go back', new Date(2026, 9, 28, 23, 30, 0)],
  ['a summer noon', new Date(2026, 5, 15, 13, 0, 0)],
];

const noonOf = (now: Date, daysAhead: number) =>
  new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysAhead, 12, 0, 0);

const pick = (slots: PrayerSlot[], key: string) => slots.find((slot) => slot.key === key)!;

const minutesOfDay = (date: Date) => date.getHours() * 60 + date.getMinutes();

describe('the next-prayer card and the daily list read the same clock', () => {
  for (const [label, now] of MOMENTS) {
    it(`shows the same prayer and the same minute (${label})`, () => {
      const next = nextPrayer(now, cairo, {});
      // The card's prayer must be exactly the slot the list shows for that calendar day.
      const fromList = pick(daySlots(noonOf(now, next.tomorrow ? 1 : 0), cairo, {}), next.slot.key);
      expect(next.slot.at.getTime()).toBe(fromList.at.getTime());
      expect(next.slot.name).toBe(fromList.name);

      // The card shows the rounded-up minute but counts down to the exact second,
      // and the shown minute is never earlier than the real time.
      const exactAt = pick(
        daySlots(noonOf(now, next.tomorrow ? 1 : 0), cairo, { rounding: 'none' }),
        next.slot.key,
      ).at;
      expect(next.remaining).toBe(exactAt.getTime() - now.getTime());
      expect(next.slot.at.getTime()).toBeGreaterThanOrEqual(exactAt.getTime());
      expect(next.slot.at.getTime() - exactAt.getTime()).toBeLessThanOrEqual(60000);

      // The fallback the card uses after isha: tomorrow's fajr, same instant the
      // list shows when the date rolls over.
      const tomorrowFajr = pick(daySlots(noonOf(now, 1), cairo, {}), 'fajr');
      const lateTonight = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 0);
      expect(nextPrayer(lateTonight, cairo, {}).slot.at.getTime()).toBe(tomorrowFajr.at.getTime());
    });
  }

  it('counts down with the hours and minutes it displays', () => {
    for (const [, now] of MOMENTS) {
      const next = nextPrayer(now, cairo, {});
      const cd = countdown(next.remaining);
      const total = Math.floor(next.remaining / 1000);
      expect(cd.hours).toBe(toArabicDigits(String(Math.floor(total / 3600)).padStart(2, '0')));
      expect(cd.minutes).toBe(toArabicDigits(String(Math.floor((total % 3600) / 60)).padStart(2, '0')));
    }
  });

  it('gives a calendar day the same times whatever hour it is opened', () => {
    const reference = daySlots(new Date(2026, 11, 8, 12, 0, 0), cairo, {}).map((s) => s.at.getTime());
    for (const hour of [0, 1, 12, 23]) {
      const slots = daySlots(new Date(2026, 11, 8, hour, 30, 0), cairo, {});
      expect(slots.map((s) => s.at.getTime()), `opened at ${hour}:30`).toEqual(reference);
    }
  });

  it('never adds an unexplained hour between one day and the next', () => {
    // Two months that contain a daylight-saving switch, plus an ordinary week.
    const spans: [number, number, number][] = [
      [2026, 11, 7],
      [2026, 11, 20],
      [2026, 3, 22],
      [2026, 3, 23],
      [2026, 9, 28],
      [2026, 9, 29],
    ];
    for (const [year, month, day] of spans) {
      const today = pick(daySlots(new Date(year, month, day, 12), cairo, {}), 'fajr').at;
      const tomorrow = pick(daySlots(new Date(year, month, day + 1, 12), cairo, {}), 'fajr').at;
      const diff = minutesOfDay(tomorrow) - minutesOfDay(today);
      // Either the wall clock barely moves, or it moves by the hour the clocks
      // themselves move. Anything else is the bug this test exists for.
      const ordinary = Math.abs(diff) <= 3;
      const switchDay = Math.abs(Math.abs(diff) - 60) <= 3;
      expect(ordinary || switchDay, `${day}/${month + 1}: ${diff} minutes`).toBe(true);
    }
  });

  it('never shows a minute earlier than the computed time, all month long', () => {
    for (const [year, month] of [
      [2026, 11],
      [2026, 3],
      [2026, 9],
    ] as const) {
      const days = new Date(year, month + 1, 0).getDate();
      for (let day = 1; day <= days; day++) {
        const shown = daySlots(new Date(year, month, day, 12), cairo, {});
        const exact = daySlots(new Date(year, month, day, 12), cairo, { rounding: 'none' });
        shown.forEach((slot, i) => {
          const gap = slot.at.getTime() - exact[i].at.getTime();
          expect(gap, `${day}/${month + 1} ${slot.key}`).toBeGreaterThanOrEqual(0);
          expect(gap, `${day}/${month + 1} ${slot.key}`).toBeLessThanOrEqual(60000);
        });
      }
    }
  });

  it('builds the month table from the same times the card shows, through both switch months', () => {
    for (const [year, month] of [
      [2026, 3],
      [2026, 9],
    ] as const) {
      const days = new Date(year, month + 1, 0).getDate();
      for (let day = 1; day <= days; day++) {
        // The month page builds its rows from a midnight date; the card uses noon.
        const row = daySlots(new Date(year, month, day), cairo, {}).map((s) => s.at.getTime());
        const reference = daySlots(new Date(year, month, day, 12), cairo, {}).map((s) => s.at.getTime());
        expect(row, `${day}/${month + 1}`).toEqual(reference);
      }
    }
  });

  it('plans notifications on the same minutes the list shows', () => {
    const now = new Date(2026, 11, 7, 22, 11, 0);
    const plan = buildSchedule(now, cairo, {}, { ...DEFAULT_NOTIF, enabled: true, adhkar: false }, 3);
    // Planned ids are day * ID_STRIDE + slot, and slots already behind us are dropped,
    // so today's fajr (22:11 already) is absent and days 1 and 2 remain.
    const fajr = plan.filter((item) => item.id % ID_STRIDE === 1);
    expect(fajr.map((item) => Math.floor(item.id / ID_STRIDE))).toEqual([1, 2]);
    for (const item of fajr) {
      const day = Math.floor(item.id / ID_STRIDE);
      const fromList = pick(daySlots(noonOf(now, day), cairo, { rounding: 'none' }), 'fajr');
      expect(item.at.getTime(), `day ${day}`).toBe(fromList.at.getTime());
    }
  });
});
