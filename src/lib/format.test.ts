import { describe, expect, it } from 'vitest';
import { countdown, formatClock, parseArabicNumber, toArabicDigits, toLatinDigits } from './format';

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

describe('formatClock', () => {
  it('isolates only the digits so the meridiem keeps its RTL place', () => {
    const out = formatClock(new Date('2026-12-07T18:18:00+02:00'));
    expect(out.startsWith('\u2066')).toBe(true);
    expect(out).toContain('\u2069 ');
    // the meridiem must sit outside the isolate, otherwise RTL flips it to the front
    expect(out.indexOf('\u2069')).toBeLessThan(out.search(/[صم]/));
    expect(out).toMatch(/^\u2066[٠-٩]{1,2}:[٠-٩]{2}\u2069 [صم]$/);
  });

  it('keeps the colon and both digit groups inside one LTR run', () => {
    const out = formatClock(new Date('2026-12-07T05:06:00+02:00'));
    const inner = out.slice(1, out.indexOf('\u2069'));
    expect(inner).toMatch(/^[٠-٩]{1,2}:[٠-٩]{2}$/);
  });
});

describe('countdown', () => {
  it('wraps the whole clock in one isolate', () => {
    expect(countdown(0).text).toBe('\u2066٠٠:٠٠:٠٠\u2069');
    expect(countdown(3_723_000).text).toBe('\u2066٠١:٠٢:٠٣\u2069');
  });

  it('labels the wait without leading zero groups', () => {
    expect(countdown(3_723_000).label).toBe('١ س ٢ د');
    expect(countdown(60_000).label).toBe('١ د ٠ ث');
    expect(countdown(40_000).label).toBe('٤٠ ث');
  });

  it('never goes negative', () => {
    expect(countdown(-5000).text).toBe('\u2066٠٠:٠٠:٠٠\u2069');
  });
});
