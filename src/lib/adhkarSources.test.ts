import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ADHKAR_SOURCE_COUNT,
  ADHKAR_SOURCE_SUBTITLE,
  ADHKAR_SOURCE_TITLE,
  ADHKAR_WITHOUT_SOURCE,
  adhkarSource,
  formatSource,
} from './adhkarSources';

interface Section { t: string; items: { x: string; r: number }[] }
const data = JSON.parse(readFileSync('public/data/adhkar.json', 'utf8')) as Section[];

const keys = data.flatMap((section, s) => section.items.map((_, i) => `${s}:${i}`));

describe('adhkar sources', () => {
  it('gives every dhikr a source except the one that was not found in either book', () => {
    expect(keys).toHaveLength(106);
    expect(ADHKAR_SOURCE_COUNT).toBe(105);
    const missing = keys.filter((key) => !adhkarSource(...(key.split(':').map(Number) as [number, number])));
    expect(missing).toEqual([...ADHKAR_WITHOUT_SOURCE]);
    expect(missing).toEqual(['0:23']);
  });

  it('names the book, the page or hadith number, and the chapter for each one', () => {
    for (const key of keys) {
      const [s, i] = key.split(':').map(Number) as [number, number];
      const source = adhkarSource(s, i);
      if (!source) continue;
      expect(['الأذكار', 'النسائي', 'صحيح مسلم', 'سنن أبي داود'], key).toContain(source.book);
      if (source.hadith) {
        // the hadith collections are cited by number, in Arabic-Indic digits
        expect(source.hadith, key).toMatch(/^[٠-٩]+$/);
      } else {
        expect(Number.isInteger(source.page), key).toBe(true);
        expect(source.page, key).toBeGreaterThan(0);
      }
      expect(source.bab.length, key).toBeGreaterThan(5);
    }
  });

  it('keeps every page inside the printed range of its edition', () => {
    for (const key of keys) {
      const [s, i] = key.split(':').map(Number) as [number, number];
      const source = adhkarSource(s, i);
      if (!source) continue;
      if (source.page === undefined) continue;
      const last = source.book === 'الأذكار' ? 638 : 608;
      expect(source.page, key).toBeLessThanOrEqual(last);
    }
  });

  it('uses an-Nasa\'i only for the six that al-Nawawi does not carry', () => {
    const nasaee = keys.filter((key) => {
      const [s, i] = key.split(':').map(Number) as [number, number];
      return adhkarSource(s, i)?.book === 'النسائي';
    });
    // 01-22, 02-06, 05-10, 07-02, 07-17, 07-18
    expect(nasaee.sort()).toEqual(['0:21', '1:5', '4:8', '6:1', '6:16', '6:17']);
  });

  it('points the eight items with a status line at al-Nawawi himself', () => {
    const eight = ['0:5', '0:6', '0:7', '0:8', '0:14', '5:2', '5:4', '7:2'];
    for (const key of eight) {
      const [s, i] = key.split(':').map(Number) as [number, number];
      const source = adhkarSource(s, i);
      expect(source?.book, key).toBe('الأذكار');
    }
    // the chapter each of those sits in, checked against the printed text
    expect(adhkarSource(5, 2)?.page).toBe(73); // بسم الله ولجنا
    expect(adhkarSource(5, 2)?.bab).toContain('دخل بيته');
    expect(adhkarSource(7, 2)?.page).toBe(475); // دعاء دخول السوق
    expect(adhkarSource(7, 2)?.bab).toContain('السوق');
    expect(adhkarSource(0, 8)?.page).toBe(159); // حسبي الله
    expect(adhkarSource(0, 14)?.page).toBe(153); // أصبحنا وأصبح الملك لله رب العالمين
  });

  it('covers the whole أذكار الصلاة section and cites it by hadith number', () => {
    const section = 8;
    for (let i = 0; i < data[section].items.length; i++) {
      const source = adhkarSource(section, i);
      expect(source, `8:${i}`).not.toBeNull();
      expect(source!.hadith, `8:${i}`).toBeTruthy();
    }
    expect(formatSource(adhkarSource(section, 0)!)).toBe('سنن أبي داود، حديث ٨٧١');
    expect(formatSource(adhkarSource(section, 1)!)).toBe('صحيح مسلم، حديث ٤٨٤');
  });

  it('formats a short label with the book and the page', () => {
    expect(formatSource({ book: 'الأذكار', page: 151, bab: 'باب ما يقال عند الصباح وعند المساء' })).toBe(
      'النووي، الأذكار ص١٥١',
    );
    expect(
      formatSource({ book: 'النسائي', page: 315, bab: 'ما يفعل من بلي بذنب وما يقول' }),
    ).toBe('النسائي، عمل اليوم والليلة ص٣١٥');
  });

  it('titles the screen with the book it comes from, not a "under review" label', () => {
    expect(ADHKAR_SOURCE_TITLE).toContain('الأذكار');
    expect(ADHKAR_SOURCE_TITLE).toContain('النووي');
    expect(ADHKAR_SOURCE_SUBTITLE).toContain('للنسائي');
  });

  it('names no contemporary grader anywhere in the source data', () => {
    const banned = /الألباني|ابن باز|ابن عثيمين|الأرنؤوط|الأرناؤوط|شعيب|islamweb|dorar|الدرر السنية|معاصر/;
    const text = keys
      .map((key) => {
        const [s, i] = key.split(':').map(Number) as [number, number];
        const source = adhkarSource(s, i);
        return source ? `${source.bab} ${source.note ?? ''}` : '';
      })
      .join(' ');
    expect(banned.test(text)).toBe(false);
  });
});
