const DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u06DD\u06DE\u06E9\u08F0-\u08F2]/g;

/** Normalises Arabic for search: drops marks, unifies letters, collapses spaces. */
export function normalizeArabic(input: string): string {
  return input
    .replace(DIACRITICS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\u0621-\u064A\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Splits a normalised query into words. */
export function queryWords(query: string): string[] {
  return normalizeArabic(query)
    .split(' ')
    .map((w) => w.trim())
    .filter((w) => w.length > 1);
}
