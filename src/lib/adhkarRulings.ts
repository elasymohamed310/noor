/**
 * Ruling flags for adhkar whose hadith ruling is weak or disputed, from
 * docs/ADHKAR_VERIFICATION.md on branch docs/phase-2b-adhkar-verification
 * (dorar.net rulings, automated text-overlap match, not scholar-reviewed).
 * Only a label is shown in the UI. The adhkar text is never changed or removed.
 * Key: `${sectionIndex}:${itemIndex}`, both 0-based as in public/data/adhkar.json.
 */
export type RulingFlag = 'weak' | 'disputed';

/** worksheet id -> flag (ids are 1-based "section-item") */
const BY_WORKSHEET_ID: Record<string, RulingFlag> = {
  '01-06': 'weak',
  '01-09': 'weak',
  '01-15': 'weak',
  '06-03': 'weak',
  '01-07': 'disputed',
  '01-08': 'disputed',
  '06-05': 'disputed',
  '08-03': 'disputed',
};

export const RULING_FLAGS: Record<string, RulingFlag> = Object.fromEntries(
  Object.entries(BY_WORKSHEET_ID).map(([id, flag]) => {
    const [s, i] = id.split('-').map(Number);
    return [`${s - 1}:${i - 1}`, flag];
  }),
);

export function rulingFlag(sectionIndex: number, itemIndex: number): RulingFlag | null {
  return RULING_FLAGS[`${sectionIndex}:${itemIndex}`] ?? null;
}

export const RULING_LABELS: Record<RulingFlag, string> = {
  weak: 'تنبيه: أغلب أحكام المحدّثين اللي لقيناها بتضعّف سند الذكر ده. النص زي ما هو، ومش مراجَع من عالم.',
  disputed: 'تنبيه: المحدّثين مختلفين في الحكم على الذكر ده (من تصحيح لتضعيف). النص زي ما هو، ومش مراجَع من عالم.',
};
