import { describe, expect, it } from 'vitest';
import { normalizeArabic } from './arabic';

describe('normalizeArabic', () => {
  it('يشيل التشكيل', () => {
    expect(normalizeArabic('قُلْ هُوَ اللَّهُ أَحَدٌ')).toContain('قل هو الله احد');
  });

  it('يوحّد الألف بأشكالها', () => {
    expect(normalizeArabic('الرَّحْمَٰن')).toBe(normalizeArabic('الرحمن'));
    expect(normalizeArabic('إسلام')).toBe(normalizeArabic('اسلام'));
  });

  it('يوحّد التاء المربوطة والياء', () => {
    expect(normalizeArabic('صلاة')).toBe(normalizeArabic('صلاه'));
    expect(normalizeArabic('موسى')).toBe(normalizeArabic('موسي'));
  });

  it('يتعامل مع نص فاضي', () => {
    expect(normalizeArabic('')).toBe('');
  });
});
