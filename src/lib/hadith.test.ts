import { describe, expect, it } from 'vitest';
import { HADITHS, hadithForDay, hadithIndex } from './hadith';

describe('hadith of the day', () => {
  it('ships a small set, each with wording, narrator, source and grading', () => {
    expect(HADITHS.length).toBeGreaterThanOrEqual(7);
    for (const h of HADITHS) {
      expect(h.text.length).toBeGreaterThan(10);
      expect(h.narrator).toContain('رضي الله');
      expect(h.source).toMatch(/صحيح (البخاري|مسلم)، حديث [٠-٩]+/);
      expect(h.grading).toBe('صحيح');
    }
  });

  it('cites no contemporary grader anywhere', () => {
    const banned = /الألباني|ابن باز|ابن عثيمين|الأرنؤوط|الأرناؤوط|شعيب|dorar|الدرر السنية|معاصر/;
    for (const h of HADITHS) {
      expect(banned.test(`${h.text} ${h.note ?? ''} ${h.grading} ${h.source}`), h.id).toBe(false);
    }
  });

  it('gives the same day the same hadith, and keeps the index in range', () => {
    const a = hadithForDay('2026-12-23');
    const b = hadithForDay('2026-12-23');
    expect(a.id).toBe(b.id);
    expect(hadithIndex('2026-12-23')).toBeGreaterThanOrEqual(0);
    expect(hadithIndex('2026-12-23')).toBeLessThan(HADITHS.length);
  });

  it('moves through the set over a month instead of sticking on one', () => {
    const seen = new Set<string>();
    for (let d = 1; d <= 30; d++) seen.add(hadithForDay(`2026-12-${String(d).padStart(2, '0')}`).id);
    expect(seen.size).toBeGreaterThan(3);
  });
});
