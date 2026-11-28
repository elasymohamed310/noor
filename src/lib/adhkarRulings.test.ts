import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RULING_FLAGS, rulingFlag } from './adhkarRulings';

interface Section { t: string; items: { x: string; r: number }[] }
const data = JSON.parse(readFileSync('public/data/adhkar.json', 'utf8')) as Section[];
const strip = (s: string) => s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[()«»]/g, '').replace(/\s+/g, ' ').trim();

// text_start_locator values from docs/data/adhkar-sources-worksheet.csv (phase-2b branch)
const LOCATORS: Record<string, string> = {
  '0:5': 'اللهم إني أصبحت أشهدك',
  '0:8': 'حسبي الله لا إله إلا هو',
  '0:14': 'أصبحنا وأصبح الملك لله رب العالمين',
  '5:2': 'بسم الله ولجنا',
  '0:6': 'اللهم ما أصبح بي من نعمة',
  '0:7': 'اللهم عافني في بدني',
  '5:4': 'يبدأ برجله اليسرى',
  '7:2': 'لا إله إلا الله وحده لا شريك له، له',
};

describe('adhkar ruling flags', () => {
  it('has 8 flags: 4 weak and 4 disputed', () => {
    const v = Object.values(RULING_FLAGS);
    expect(v.filter((f) => f === 'weak')).toHaveLength(4);
    expect(v.filter((f) => f === 'disputed')).toHaveLength(4);
  });

  it('every flag points at the dhikr whose text starts with the worksheet locator', () => {
    for (const [key, locator] of Object.entries(LOCATORS)) {
      const [s, i] = key.split(':').map(Number);
      expect(rulingFlag(s, i), key).not.toBeNull();
      expect(strip(data[s].items[i].x).startsWith(strip(locator)), key).toBe(true);
    }
  });

  it('does not flag unrelated items', () => {
    expect(rulingFlag(0, 0)).toBeNull();
    expect(rulingFlag(-1, 0)).toBeNull();
  });
});
