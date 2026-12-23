import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PRE_PRAYER,
  PRE_PRAYER_MAX,
  PRE_PRAYER_MIN,
  clampPrePrayerMinutes,
  normalisePrePrayer,
  prePrayerLabel,
  prePrayerTitle,
} from './prePrayer';

describe('pre-prayer reminder setting', () => {
  it('is off with ten minutes until the user asks for it', () => {
    expect(DEFAULT_PRE_PRAYER).toEqual({ enabled: false, minutes: 10 });
  });

  it('reads a stored payload field by field and fills what is missing', () => {
    expect(normalisePrePrayer(undefined)).toEqual(DEFAULT_PRE_PRAYER);
    expect(normalisePrePrayer(null)).toEqual(DEFAULT_PRE_PRAYER);
    expect(normalisePrePrayer('junk')).toEqual(DEFAULT_PRE_PRAYER);
    expect(normalisePrePrayer({ enabled: true })).toEqual({ enabled: true, minutes: 10 });
    expect(normalisePrePrayer({ minutes: 5 })).toEqual({ enabled: false, minutes: 5 });
    expect(normalisePrePrayer({ enabled: true, minutes: 15 })).toEqual({ enabled: true, minutes: 15 });
  });

  it('keeps the minutes inside the range it promises', () => {
    expect(clampPrePrayerMinutes(0)).toBe(PRE_PRAYER_MIN);
    expect(clampPrePrayerMinutes(-30)).toBe(PRE_PRAYER_MIN);
    expect(clampPrePrayerMinutes(500)).toBe(PRE_PRAYER_MAX);
    expect(clampPrePrayerMinutes(12.6)).toBe(13);
    expect(clampPrePrayerMinutes(Number.NaN)).toBe(DEFAULT_PRE_PRAYER.minutes);
    expect(normalisePrePrayer({ enabled: true, minutes: 900 })).toEqual({
      enabled: true,
      minutes: PRE_PRAYER_MAX,
    });
  });

  it('says the reminder in words the settings row can print', () => {
    const arabic = (value: string | number) => String(value).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
    expect(prePrayerLabel(10)).toBe('قبل كل صلاة 10 د');
    expect(prePrayerLabel(10, 'fajr', arabic)).toBe('قبل الفجر ١٠ د');
    expect(prePrayerTitle(5, 'isha', arabic)).toBe('قبل العشاء ٥ د');
    // an out-of-range value is printed as the value that will actually be planned
    expect(prePrayerLabel(0)).toBe('قبل كل صلاة 1 د');
  });
});
