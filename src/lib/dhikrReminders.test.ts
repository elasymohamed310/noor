import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DHIKR_REMINDERS,
  DHIKR_REMINDERS,
  DHIKR_REMINDER_ORDER,
  describeReminder,
  normaliseDhikrReminders,
} from './dhikrReminders';

describe('dhikr reminders', () => {
  it('has a default for every reminder and a label for every default', () => {
    expect(DHIKR_REMINDER_ORDER).toHaveLength(Object.keys(DEFAULT_DHIKR_REMINDERS).length);
    for (const id of DHIKR_REMINDER_ORDER) {
      expect(DEFAULT_DHIKR_REMINDERS[id]).toBeTruthy();
      expect(DHIKR_REMINDERS[id].title.length).toBeGreaterThan(0);
    }
  });

  it('keeps the old behaviour by default: morning after Fajr, evening after Asr, the rest off', () => {
    expect(DEFAULT_DHIKR_REMINDERS.morning).toMatchObject({ enabled: true, anchor: 'fajr', offset: 45 });
    expect(DEFAULT_DHIKR_REMINDERS.evening).toMatchObject({ enabled: true, anchor: 'asr', offset: 30 });
    const others = DHIKR_REMINDER_ORDER.filter((id) => id !== 'morning' && id !== 'evening');
    expect(others.every((id) => DEFAULT_DHIKR_REMINDERS[id].enabled === false)).toBe(true);
  });

  it('points each reminder at a real section of the adhkar data', () => {
    for (const id of DHIKR_REMINDER_ORDER) {
      expect(DHIKR_REMINDERS[id].sectionIndex).toBeGreaterThanOrEqual(0);
      expect(DHIKR_REMINDERS[id].section.length).toBeGreaterThan(0);
    }
  });

  it('normalises a stored payload without dropping valid values', () => {
    const stored = { morning: { enabled: false, anchor: 'isha', offset: -20, time: '05:00' }, sleep: { enabled: true } };
    const out = normaliseDhikrReminders(stored);
    expect(out.morning).toEqual({ enabled: false, anchor: 'isha', offset: -20, time: '05:00' });
    // partial entries keep the missing fields from the defaults
    expect(out.sleep).toEqual({ ...DEFAULT_DHIKR_REMINDERS.sleep, enabled: true });
    expect(out.evening).toEqual(DEFAULT_DHIKR_REMINDERS.evening);
  });

  it('falls back to the defaults for junk, not to a crash', () => {
    expect(normaliseDhikrReminders(undefined)).toEqual(DEFAULT_DHIKR_REMINDERS);
    expect(normaliseDhikrReminders('nope')).toEqual(DEFAULT_DHIKR_REMINDERS);
    const out = normaliseDhikrReminders({ morning: { anchor: 'mars', offset: 'x', time: '99' } });
    expect(out.morning).toEqual(DEFAULT_DHIKR_REMINDERS.morning);
  });

  it('describes anchors in Arabic, before and after the prayer', () => {
    const base = DEFAULT_DHIKR_REMINDERS.morning;
    expect(describeReminder({ ...base, anchor: 'fajr', offset: 45 })).toBe('بعد الفجر 45 د');
    expect(describeReminder({ ...base, anchor: 'asr', offset: -10 })).toBe('قبل العصر 10 د');
    expect(describeReminder({ ...base, anchor: 'clock', time: '22:30' })).toBe('10:30 م');
    expect(describeReminder({ ...base, anchor: 'everyPrayer', offset: 0 })).toBe('مع كل صلاة');
  });
});
