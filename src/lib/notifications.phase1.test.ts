import { describe, expect, it } from 'vitest';
import {
  CHANNEL_ADHKAR,
  CHANNEL_ADHAN,
  CHANNEL_PRAYER,
  DEFAULT_NOTIF,
  DAYS_AHEAD,
  FASTING_SLOT,
  ID_STRIDE,
  PRE_PRAYER_DAYS_AHEAD,
  PRE_PRAYER_SLOT,
  buildSchedule,
  type NotifSettings,
} from './notifications';
import { DEFAULT_DHIKR_REMINDERS, DHIKR_REMINDER_ORDER } from './dhikrReminders';
import { hijriNumbers } from './hijri';
import { parseNotifDest } from './notifDest';
import { PRAYER_LABELS, daySlots } from './prayer';

const cairo = { name: 'القاهرة', lat: 30.0444, lng: 31.2357 };
const now = new Date(2026, 11, 22, 15, 0, 0); // 22 Dec 2026, 3 pm, Cairo
const slotOf = (id: number) => id % ID_STRIDE;
const PRE_PRAYER_SLOTS = Object.values(PRE_PRAYER_SLOT);
const FASTING_SLOTS = Object.values(FASTING_SLOT) as number[];

const on: NotifSettings = { ...DEFAULT_NOTIF, enabled: true };

/** The prayer instants the planner itself uses, for the day a notification lands on. */
function prayerAt(date: Date, key: 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'): Date {
  return daySlots(date, cairo, { rounding: 'none' }).find((s) => s.key === key)!.at;
}

describe('an install that predates the new reminders', () => {
  it('plans exactly what it planned before: no pre-prayer, no fasting', () => {
    // what a stored payload from the previous version looks like
    const stored: NotifSettings = {
      enabled: true,
      prayers: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
      adhanSound: true,
      adhkar: true,
      dhikrReminders: DEFAULT_DHIKR_REMINDERS,
      khatma: { enabled: false, time: '20:00' },
    };
    const plan = buildSchedule(now, cairo, {}, stored);
    expect(plan.some((n) => PRE_PRAYER_SLOTS.includes(slotOf(n.id)))).toBe(false);
    expect(plan.some((n) => FASTING_SLOTS.includes(slotOf(n.id)))).toBe(false);
    // the reminders that existed keep their ids
    expect(plan.filter((n) => n.title.startsWith('حان الآن')).every((n) => slotOf(n.id) >= 1 && slotOf(n.id) <= 5)).toBe(true);
    expect(plan.filter((n) => n.title.startsWith('أذكار')).every((n) => slotOf(n.id) >= 7 && slotOf(n.id) <= 15)).toBe(true);
  });
});

describe('the reminder before each prayer', () => {
  it('is off until the user turns it on', () => {
    expect(buildSchedule(now, cairo, {}, on).some((n) => PRE_PRAYER_SLOTS.includes(slotOf(n.id)))).toBe(false);
  });

  it('sits the chosen minutes before each prayer, for two weeks', () => {
    const plan = buildSchedule(now, cairo, {}, { ...on, prePrayer: { enabled: true, minutes: 10 } });
    const items = plan.filter((n) => PRE_PRAYER_SLOTS.includes(slotOf(n.id)));
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      const key = (Object.keys(PRE_PRAYER_SLOT) as (keyof typeof PRE_PRAYER_SLOT)[]).find(
        (k) => PRE_PRAYER_SLOT[k] === slotOf(item.id),
      )!;
      expect(prayerAt(item.at, key).getTime() - item.at.getTime()).toBe(10 * 60000);
      expect(item.title).toBe(`قبل ${PRAYER_LABELS[key]} ١٠ د`);
    }
    // five a day over the two-week window, minus whatever already passed today
    const days = new Set(items.map((n) => Math.floor(n.id / ID_STRIDE)));
    expect(Math.max(...days)).toBe(PRE_PRAYER_DAYS_AHEAD - 1);
    expect(items.length).toBeLessThanOrEqual(PRE_PRAYER_DAYS_AHEAD * 5);
  });

  it('never uses the adhan sound, even when the adhan is on', () => {
    const plan = buildSchedule(now, cairo, {}, {
      ...on,
      adhanSound: true,
      prePrayer: { enabled: true, minutes: 5 },
    });
    const items = plan.filter((n) => PRE_PRAYER_SLOTS.includes(slotOf(n.id)));
    expect(items.every((n) => n.channelId === CHANNEL_PRAYER)).toBe(true);
    expect(items.every((n) => n.channelId !== CHANNEL_ADHAN)).toBe(true);
    // and it wants an exact alarm, like the prayer itself
    expect(items.every((n) => n.exact)).toBe(true);
    expect(items.every((n) => parseNotifDest(n.dest).dest === 'home')).toBe(true);
  });

  it('follows the per-prayer switches', () => {
    const plan = buildSchedule(now, cairo, {}, {
      ...on,
      prayers: { fajr: false, dhuhr: true, asr: false, maghrib: false, isha: false },
      prePrayer: { enabled: true, minutes: 15 },
    });
    const slots = new Set(plan.filter((n) => PRE_PRAYER_SLOTS.includes(slotOf(n.id))).map((n) => slotOf(n.id)));
    expect([...slots]).toEqual([PRE_PRAYER_SLOT.dhuhr]);
  });

  it('clamps a stored minute count instead of planning a wild time', () => {
    const plan = buildSchedule(now, cairo, {}, { ...on, prePrayer: { enabled: true, minutes: 500 } });
    const item = plan.find((n) => slotOf(n.id) === PRE_PRAYER_SLOT.fajr)!;
    expect(prayerAt(item.at, 'fajr').getTime() - item.at.getTime()).toBe(60 * 60000);
  });

  it('never plans a time that has already passed today', () => {
    // 3 pm: fajr and dhuhr are gone, asr onwards are still ahead
    const plan = buildSchedule(now, cairo, {}, { ...on, prePrayer: { enabled: true, minutes: 10 } });
    const today = plan.filter((n) => Math.floor(n.id / ID_STRIDE) === 0 && PRE_PRAYER_SLOTS.includes(slotOf(n.id)));
    expect(today.every((n) => n.at > now)).toBe(true);
    expect(today.some((n) => slotOf(n.id) === PRE_PRAYER_SLOT.fajr)).toBe(false);
    expect(plan.every((n) => n.at > now)).toBe(true);
  });
});

describe('the fasting reminders', () => {
  it('are off until the user turns them on', () => {
    expect(buildSchedule(now, cairo, {}, on).some((n) => FASTING_SLOTS.includes(slotOf(n.id)))).toBe(false);
  });

  it('land on the white days of the hijri month and open the calendar', () => {
    const plan = buildSchedule(now, cairo, {}, { ...on, fasting: { ...DEFAULT_NOTIF.fasting!, whiteDays: true } });
    const items = plan.filter((n) => slotOf(n.id) === FASTING_SLOT.white);
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      const day = hijriNumbers(item.at).day;
      expect([13, 14, 15]).toContain(day);
      expect(item.title).toBe('الأيام البيض');
      expect(item.channelId).toBe(CHANNEL_ADHKAR);
      expect(parseNotifDest(item.dest)).toEqual({ dest: 'calendar' });
    }
  });

  it('follow the user hijri day offset', () => {
    const settings: NotifSettings = { ...on, fasting: { ...DEFAULT_NOTIF.fasting!, whiteDays: true } };
    const plain = buildSchedule(now, cairo, {}, settings, DAYS_AHEAD, 0).filter((n) => slotOf(n.id) === FASTING_SLOT.white);
    const shifted = buildSchedule(now, cairo, {}, settings, DAYS_AHEAD, 1).filter((n) => slotOf(n.id) === FASTING_SLOT.white);
    expect(plain.length).toBeGreaterThan(0);
    // a one-day offset moves every white day one calendar day earlier, so the
    // shifted reminders land on the day before a reminder of the plain plan
    expect(shifted.length).toBeGreaterThan(0);
    // +1 reads a hijri label one day ahead, so each reminder lands on a Gregorian
    // day the plain plan calls 12, 13 or 14
    expect(shifted.every((n) => [13, 14, 15].includes(hijriNumbers(n.at, 1).day))).toBe(true);
    expect(shifted.every((n) => [12, 13, 14].includes(hijriNumbers(n.at, 0).day))).toBe(true);
    const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    expect(shifted.map((n) => key(n.at))).not.toEqual(plain.map((n) => key(n.at)));
  });

  it('add Monday and Thursday only when that switch is on', () => {
    const settings: NotifSettings = { ...on, fasting: { ...DEFAULT_NOTIF.fasting!, weekdays: true } };
    const plan = buildSchedule(now, cairo, {}, settings);
    const weekdays = plan.filter((n) => slotOf(n.id) === FASTING_SLOT.monday || slotOf(n.id) === FASTING_SLOT.thursday);
    expect(weekdays.length).toBeGreaterThan(0);
    for (const item of weekdays) {
      const day = item.at.getDay();
      expect(day).toBe(slotOf(item.id) === FASTING_SLOT.monday ? 1 : 4);
      expect(item.title).toBe(day === 1 ? 'صيام الاثنين' : 'صيام الخميس');
    }
    // the white days stay off
    expect(plan.some((n) => slotOf(n.id) === FASTING_SLOT.white)).toBe(false);
  });

  it('send one reminder, not two, when a Monday or Thursday is also a white day', () => {
    const settings: NotifSettings = { ...on, fasting: { ...DEFAULT_NOTIF.fasting!, whiteDays: true, weekdays: true } };
    const plan = buildSchedule(now, cairo, {}, settings);
    const days = new Map<string, number>();
    for (const item of plan.filter((n) => FASTING_SLOTS.includes(slotOf(n.id)))) {
      const key = `${item.at.getFullYear()}-${item.at.getMonth()}-${item.at.getDate()}`;
      days.set(key, (days.get(key) ?? 0) + 1);
    }
    expect([...days.values()].every((count) => count === 1)).toBe(true);
  });

  it('fire after Fajr by default and at the clock time the user picked', () => {
    const whiteDays = { ...DEFAULT_NOTIF.fasting!, whiteDays: true };
    const afterFajr = buildSchedule(now, cairo, {}, { ...on, fasting: whiteDays }).find(
      (n) => slotOf(n.id) === FASTING_SLOT.white,
    )!;
    expect(afterFajr.at.getTime() - prayerAt(afterFajr.at, 'fajr').getTime()).toBe(30 * 60000);

    const at7 = buildSchedule(now, cairo, {}, {
      ...on,
      fasting: { ...whiteDays, anchor: 'clock', time: '07:05' },
    }).find((n) => slotOf(n.id) === FASTING_SLOT.white)!;
    expect(at7.at.getHours()).toBe(7);
    expect(at7.at.getMinutes()).toBe(5);
  });
});

describe('the whole plan', () => {
  it('gives every notification a destination and a unique id', () => {
    const everyDhikr: Record<string, { enabled: boolean; anchor: string; offset: number; time: string }> = {};
    for (const id of DHIKR_REMINDER_ORDER) everyDhikr[id] = { ...DEFAULT_DHIKR_REMINDERS[id], enabled: true };
    const plan = buildSchedule(now, cairo, {}, {
      ...on,
      dhikrReminders: everyDhikr as never,
      khatma: { enabled: true, time: '21:00' },
      prePrayer: { enabled: true, minutes: 10 },
      fasting: { ...DEFAULT_NOTIF.fasting!, whiteDays: true, weekdays: true },
    });
    expect(new Set(plan.map((n) => n.id)).size).toBe(plan.length);
    expect(plan.every((n) => typeof n.dest === 'object' && n.dest !== null)).toBe(true);
    expect(plan.every((n) => n.at > now)).toBe(true);
  });

  it('stays under Android\'s alarm budget even with every reminder on', () => {
    const everyDhikr: Record<string, { enabled: boolean; anchor: string; offset: number; time: string }> = {};
    for (const id of DHIKR_REMINDER_ORDER) everyDhikr[id] = { ...DEFAULT_DHIKR_REMINDERS[id], enabled: true };
    const plan = buildSchedule(now, cairo, {}, {
      ...on,
      dhikrReminders: everyDhikr as never,
      khatma: { enabled: true, time: '21:00' },
      prePrayer: { enabled: true, minutes: 10 },
      fasting: { ...DEFAULT_NOTIF.fasting!, whiteDays: true, weekdays: true },
    });
    // Android keeps roughly 500 pending alarms per app
    expect(plan.length).toBeLessThan(500);
  });
});
