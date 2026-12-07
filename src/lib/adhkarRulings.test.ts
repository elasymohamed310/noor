import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ADHKAR_NOTES, adhkarNote } from './adhkarRulings';

interface Section { t: string; items: { x: string; r: number }[] }
const data = JSON.parse(readFileSync('public/data/adhkar.json', 'utf8')) as Section[];
const strip = (s: string) => s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[()«»]/g, '').replace(/\s+/g, ' ').trim();

// text_start_locator values from docs/data/adhkar-sources-worksheet.csv (phase-2b branch)
const LOCATORS: Record<string, string> = {
  '0:5': 'اللهم إني أصبحت أشهدك',
  '0:6': 'اللهم ما أصبح بي من نعمة',
  '0:7': 'اللهم عافني في بدني',
  '0:8': 'حسبي الله لا إله إلا هو',
  '0:14': 'أصبحنا وأصبح الملك لله رب العالمين',
  '5:2': 'بسم الله ولجنا',
  '5:4': 'يبدأ برجله اليسرى',
  '7:2': 'لا إله إلا الله وحده لا شريك له، له',
};

const all = Object.entries(ADHKAR_NOTES);

describe('adhkar status lines', () => {
  it('covers exactly the 8 items that were unresolved', () => {
    expect(all).toHaveLength(8);
    expect(Object.keys(ADHKAR_NOTES).sort()).toEqual(Object.keys(LOCATORS).sort());
  });

  it('gives each one a short verdict, and only from the agreed vocabulary', () => {
    const allowed = ['حديث صحيح', 'حديث حسن', 'حديث فيه خلاف', 'موقوف على أبي الدرداء'];
    for (const [key, note] of all) {
      expect(allowed, key).toContain(note.verdict);
    }
    const count = (v: string) => all.filter(([, n]) => n.verdict === v).length;
    expect(count('حديث صحيح')).toBe(1);
    expect(count('حديث حسن')).toBe(3);
    expect(count('حديث فيه خلاف')).toBe(3);
    expect(count('موقوف على أبي الدرداء')).toBe(1);
  });

  it('names no contemporary grader and never cites dorar', () => {
    const banned = /الألباني|ابن باز|ابن عثيمين|الأرنؤوط|الأرناؤوط|شعيب|إسلام ويب|islamweb|dorar|الدرر السنية|معاصر/;
    const text = JSON.stringify(ADHKAR_NOTES);
    expect(banned.test(text)).toBe(false);
  });

  it('every note quotes a classical scholar with the place it was read', () => {
    for (const [key, note] of all) {
      expect(note.refs.length, key).toBeGreaterThan(0);
      expect(note.quotes.length, key).toBeGreaterThan(0);
      for (const ref of note.refs) expect(ref.trim().length, key).toBeGreaterThan(3);
      for (const q of note.quotes) {
        expect(q.who.trim().length, key).toBeGreaterThan(1);
        expect(q.verdict.trim().length, key).toBeGreaterThan(10);
        // the source must carry a locator: a page (ص) or a volume/page (٢/٣٩٠)
        expect(/ص\s*[٠-٩0-9]|[٠-٩]\/[٠-٩]/.test(q.source), `${key} ${q.source}`).toBe(true);
      }
    }
  });

  it('the disputed ones state both sides and do not invent a consensus', () => {
    for (const [key, note] of all) {
      if (note.verdict !== 'حديث فيه خلاف') continue;
      expect(note.lean, key).toBeTruthy();
      expect(note.lean!.length, key).toBeGreaterThan(20);
      expect(note.quotes.length, key).toBeGreaterThanOrEqual(2);
      expect(JSON.stringify(note), key).not.toContain('الجمهور');
    }
  });

  it('01-09 is a saying of Abu al-Darda and says so on the line', () => {
    const note = adhkarNote(0, 8)!;
    expect(note.verdict).toBe('موقوف على أبي الدرداء');
    expect(note.lean).toContain('رفعه');
    const quotes = JSON.stringify(note.quotes);
    expect(quotes).toContain('أبي الدرداء');
    expect(quotes).toContain('غير مرفوع');
  });

  it('01-15 says the evening wording is an instruction, not a separate form', () => {
    const note = adhkarNote(0, 14)!;
    expect(note.verdict).toBe('حديث فيه خلاف');
    expect(note.lean).toContain('أمر');
    expect(note.lean).toContain('ثم إذا أمسى فليقل مثل ذلك');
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
});
