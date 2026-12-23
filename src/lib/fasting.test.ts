import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FASTING,
  fastingKind,
  fastingReminder,
  fastingReminderAt,
  normaliseFasting,
} from './fasting';
import { hijriNumbers } from './hijri';

/** The first date at or after `from` whose hijri day is `day`. */
function hijriDay(from: Date, day: number, offsetDays = 0): Date {
  const date = new Date(from.getFullYear(), from.getMonth(), from.getDate(), 12, 0, 0);
  for (let i = 0; i < 70; i++) {
    if (hijriNumbers(date, offsetDays).day === day) return new Date(date);
    date.setDate(date.getDate() + 1);
  }
  throw new Error(`no hijri day ${day} found`);
}

/** The first Monday (weekday 1) or Thursday (4) at or after `from`. */
function weekday(from: Date, weekdayNumber: 1 | 4): Date {
  const date = new Date(from.getFullYear(), from.getMonth(), from.getDate(), 12, 0, 0);
  while (date.getDay() !== weekdayNumber) date.setDate(date.getDate() + 1);
  return date;
}

describe('fasting reminder setting', () => {
  it('has both switches off and sits thirty minutes after Fajr', () => {
    expect(DEFAULT_FASTING).toEqual({
      whiteDays: false,
      weekdays: false,
      anchor: 'fajr',
      offset: 30,
      time: '05:30',
    });
  });

  it('reads a stored payload field by field and fills what is missing', () => {
    expect(normaliseFasting(undefined)).toEqual(DEFAULT_FASTING);
    expect(normaliseFasting({ whiteDays: true })).toEqual({ ...DEFAULT_FASTING, whiteDays: true });
    expect(normaliseFasting({ weekdays: true, anchor: 'clock', time: '06:15' })).toEqual({
      ...DEFAULT_FASTING,
      weekdays: true,
      anchor: 'clock',
      time: '06:15',
    });
    // junk keeps the default instead of reaching the planner
    expect(normaliseFasting({ anchor: 'noon', time: 'later', offset: -5 })).toEqual(DEFAULT_FASTING);
  });
});

describe('which day is a fasting day', () => {
  const from = new Date(2026, 11, 1, 12, 0, 0);

  it('counts 13, 14 and 15 of the hijri month, not the Gregorian one', () => {
    for (const day of [13, 14, 15]) {
      const date = hijriDay(from, day);
      expect(hijriNumbers(date).day).toBe(day);
      expect(fastingKind(date)).toBe('white');
    }
    // the hijri 13th and the Gregorian 13th are different days: on this one the
    // hijri day is 13 while the Gregorian day is 22
    const white = hijriDay(from, 13);
    expect(white.getDate()).toBe(22);
    expect(fastingKind(white)).toBe('white');
  });

  it('follows the user hijri offset the calendar screen uses', () => {
    const date = hijriDay(from, 12);
    expect(hijriNumbers(date, 0).day).toBe(12);
    expect(fastingKind(date, 1)).toBe('white');
    expect(fastingKind(date, -1)).not.toBe('white');
  });

  it('names Monday and Thursday', () => {
    expect(fastingKind(weekday(from, 1))).toBe('monday');
    expect(fastingKind(weekday(from, 4))).toBe('thursday');
  });
});

describe('the reminder a day gets', () => {
  const from = new Date(2026, 11, 1, 12, 0, 0);

  it('is nothing while both switches are off', () => {
    const white = hijriDay(from, 13);
    expect(fastingReminder(white, DEFAULT_FASTING)).toBeNull();
    expect(fastingReminder(weekday(from, 1), DEFAULT_FASTING)).toBeNull();
  });

  it('is the white day when that switch is on, with the hijri day in the body', () => {
    const white = hijriDay(from, 13);
    const reminder = fastingReminder(white, { ...DEFAULT_FASTING, whiteDays: true });
    expect(reminder?.kind).toBe('white');
    expect(reminder?.title).toBe('الأيام البيض');
    expect(reminder?.body).toContain('١٣');
  });

  it('is Monday or Thursday only when that switch is on', () => {
    const monday = weekday(from, 1);
    expect(fastingReminder(monday, { ...DEFAULT_FASTING, whiteDays: true })).toBeNull();
    const withWeekdays = fastingReminder(monday, { ...DEFAULT_FASTING, weekdays: true });
    expect(withWeekdays?.title).toBe('صيام الاثنين');
    const thursday = weekday(from, 4);
    expect(fastingReminder(thursday, { ...DEFAULT_FASTING, weekdays: true })?.title).toBe('صيام الخميس');
  });

  it('sends one reminder, not two, when Monday is also a white day', () => {
    // walk to a Monday that is 13, 14 or 15 hijri
    const date = new Date(from);
    let found: Date | null = null;
    for (let i = 0; i < 400 && !found; i++) {
      const day = date.getDay();
      if ((day === 1 || day === 4) && [13, 14, 15].includes(hijriNumbers(date).day)) found = new Date(date);
      date.setDate(date.getDate() + 1);
    }
    expect(found).not.toBeNull();
    const both = { ...DEFAULT_FASTING, whiteDays: true, weekdays: true };
    expect(fastingReminder(found!, both)?.kind).toBe('white');
    // with the white days off, the same day still gets the weekday reminder
    expect(fastingReminder(found!, { ...both, whiteDays: false })?.kind).toBe(found!.getDay() === 1 ? 'monday' : 'thursday');
  });
});

describe('when on that day it fires', () => {
  const day = new Date(2026, 11, 13, 0, 0, 0);
  const fajr = new Date(2026, 11, 13, 5, 12, 0);

  it('counts from Fajr by default', () => {
    const at = fastingReminderAt(day, DEFAULT_FASTING, fajr);
    expect(at?.getHours()).toBe(5);
    expect(at?.getMinutes()).toBe(42);
  });

  it('uses the clock time the user picked', () => {
    const at = fastingReminderAt(day, { ...DEFAULT_FASTING, anchor: 'clock', time: '07:05' }, fajr);
    expect(at?.getHours()).toBe(7);
    expect(at?.getMinutes()).toBe(5);
  });

  it('gives up on an unreadable clock time instead of planning midnight', () => {
    expect(fastingReminderAt(day, { ...DEFAULT_FASTING, anchor: 'clock', time: '99:99' }, fajr)).toBeNull();
  });
});
