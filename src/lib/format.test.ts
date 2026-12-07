import { describe, expect, it } from 'vitest';
import { parseArabicNumber, toArabicDigits, toLatinDigits } from './format';

describe('Arabic numbers', () => {
  it('reads a page number typed on an Arabic keyboard', () => {
    expect(parseArabicNumber('٦٠٤')).toBe(604);
    expect(parseArabicNumber('٦')).toBe(6);
    expect(parseArabicNumber('٥٨٧')).toBe(587);
  });

  it('reads Latin digits the same way', () => {
    expect(parseArabicNumber('604')).toBe(604);
    expect(parseArabicNumber('1')).toBe(1);
  });

  it('reads Persian digits and mixed input', () => {
    expect(parseArabicNumber('۶۰۴')).toBe(604);
    expect(parseArabicNumber(' ٦٠٤ ')).toBe(604);
    expect(parseArabicNumber('صفحة ١٢')).toBe(12);
  });

  it('returns null when there is no digit', () => {
    expect(parseArabicNumber('')).toBeNull();
    expect(parseArabicNumber('   ')).toBeNull();
    expect(parseArabicNumber('صفحة')).toBeNull();
  });

  it('converts both ways', () => {
    expect(toLatinDigits('٦٠٤')).toBe('604');
    expect(toLatinDigits('۶۰۴')).toBe('604');
    expect(toLatinDigits('abc٦٠٤')).toBe('abc604');
    expect(toArabicDigits(604)).toBe('٦٠٤');
    expect(toArabicDigits(toLatinDigits('٦٠٤'))).toBe('٦٠٤');
  });
});
