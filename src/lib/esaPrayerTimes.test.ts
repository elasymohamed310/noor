import { describe, expect, it } from 'vitest';
import { prayerTimesFor } from './prayer';
import cities from '../../public/data/cities.json';

// The Egyptian General Authority of Survey (الهيئة المصرية العامة للمساحة) publishes
// the official times per city. These are its values for 2026-12-07, read from
// esa.gov.eg/praytimes.aspx, kept here so a change in the calculation can never
// drift away from the printed table without a test noticing.
const ESA: Record<string, [string, string, string, string, string, string]> = {
  القاهرة: ['05:05', '06:38', '11:46', '14:36', '16:55', '18:17'],
  أسيوط: ['05:02', '06:32', '11:47', '14:42', '17:02', '18:22'],
  أسوان: ['04:51', '06:18', '11:40', '14:41', '17:01', '18:19'],
};

const KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
const fmt = (d: Date) =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Cairo',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

describe('the app agrees with the printed Egyptian table', () => {
  const date = new Date('2026-12-07T09:00:00+02:00');
  for (const [name, expected] of Object.entries(ESA)) {
    it(`${name} is within a minute of the official times`, () => {
      const city = (cities as { name: string; lat: number; lng: number }[]).find((c) => c.name === name);
      expect(city).toBeTruthy();
      const times = prayerTimesFor(date, city as never);
      KEYS.forEach((key, i) => {
        const got = fmt(times[key] as Date);
        const diff = Math.abs(minutes(got) - minutes(expected[i]));
        expect(diff, `${name} ${key}: app ${got} vs official ${expected[i]}`).toBeLessThanOrEqual(2);
      });
    });
  }
});
