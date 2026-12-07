import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ADHKAR_NOTES, WEAK_IN_VIRTUES, adhkarNote } from './adhkarRulings';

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

describe('adhkar evidence notes', () => {
  it('covers exactly the 8 items that were unresolved', () => {
    expect(Object.keys(ADHKAR_NOTES)).toHaveLength(8);
    expect(Object.keys(ADHKAR_NOTES).sort()).toEqual(Object.keys(LOCATORS).sort());
  });

  it('summarises the quoted rulings: 2 hasan, 5 disputed, 1 weakened', () => {
    const v = Object.values(ADHKAR_NOTES).map((n) => n.status);
    expect(v.filter((s) => s === 'hasan')).toHaveLength(2);
    expect(v.filter((s) => s === 'disputed')).toHaveLength(5);
    expect(v.filter((s) => s === 'weakened')).toHaveLength(1);
  });

  it('every note cites where the wording is published and quotes at least one ruling', () => {
    for (const [key, note] of Object.entries(ADHKAR_NOTES)) {
      expect(note.refs.length, key).toBeGreaterThan(0);
      expect(note.rulings.length, key).toBeGreaterThan(0);
      for (const ref of note.refs) expect(ref.trim().length, key).toBeGreaterThan(3);
      for (const r of note.rulings) {
        expect(r.who.trim().length, key).toBeGreaterThan(1);
        expect(r.source.trim().length, key).toBeGreaterThan(1);
        expect(r.verdict.trim().length, key).toBeGreaterThan(1);
      }
    }
  });

  it('every note points at the dhikr whose text starts with the worksheet locator', () => {
    for (const [key, locator] of Object.entries(LOCATORS)) {
      const [s, i] = key.split(':').map(Number);
      expect(adhkarNote(s, i), key).not.toBeNull();
      expect(strip(data[s].items[i].x).startsWith(strip(locator)), key).toBe(true);
    }
  });

  it('does not flag unrelated items', () => {
    expect(adhkarNote(0, 0)).toBeNull();
    expect(adhkarNote(-1, 0)).toBeNull();
  });

  it('the market dhikr keeps the published "لا يموت" wording, not the broken kasra', () => {
    const text = data[7].items[2].x;
    expect(text).toContain('لَا يَمُوتُ');
    expect(text).not.toContain('لاِ');
  });

  it('01-09 is labelled as a saying of Abu al-Darda, not a Prophetic hadith', () => {
    const note = adhkarNote(0, 8)!;
    expect(note.attribution).toContain('أبي الدرداء');
    expect(note.attribution).toContain('موقوف');
    const others = Object.entries(ADHKAR_NOTES).filter(([k]) => k !== '0:8');
    expect(others.every(([, n]) => !n.attribution)).toBe(true);
  });

  it('the collapsed line carries the graders\' own words, not a generic phrase', () => {
    const words = ['ضعيف', 'حسن', 'صحيح', 'موقوف', 'منكرة', 'معلول', 'غريب'];
    for (const [key, note] of Object.entries(ADHKAR_NOTES)) {
      expect(note.summary.trim().length, key).toBeGreaterThan(8);
      expect(words.some((w) => note.summary.includes(w)), key).toBe(true);
      expect(note.summary).not.toContain('مختلفين فيه');
    }
  });

  it('quotes the conditions for acting on a weak hadith in acts of virtue, with its source', () => {
    expect(WEAK_IN_VIRTUES.conditions).toHaveLength(4);
    expect(WEAK_IN_VIRTUES.conditions.join(' ')).toContain('فضائل الأعمال');
    expect(WEAK_IN_VIRTUES.conditions.join(' ')).toContain('شديد الضعف');
    expect(WEAK_IN_VIRTUES.conditions.join(' ')).toContain('الاحتياط');
    expect(WEAK_IN_VIRTUES.source).toContain('١٩٨٢٦');
  });
});
