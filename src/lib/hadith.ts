/**
 * حديث اليوم — a small fixed set that ships with the app and is read offline.
 *
 * Rules this file follows (the app's existing religious-sourcing rules):
 * - Only صحيح collections here: al-Bukhari and Muslim. Their hadiths are
 *   accepted as صحيح by the ummah's agreement, so no modern grader's label is
 *   needed or used anywhere.
 * - The wording of each one was read in the collection's own text; the source
 *   line names the collection and the number printed there.
 * - Nothing weak, nothing fabricated, nothing paraphrased into a new meaning.
 */
export interface Hadith {
  /** stable id, also the key for sharing */
  id: string;
  text: string;
  narrator: string;
  /** collection and hadith number, in Arabic-Indic digits */
  source: string;
  /** صحيح only, worded as the collection itself stands, never a modern grader */
  grading: string;
  /** anything the reader should know about the excerpt */
  note?: string;
}

export const HADITHS: Hadith[] = [
  {
    id: 'bukhari-1',
    text: 'إنَّما الأعمالُ بالنِّيَّات، وإنَّما لكلِّ امرئٍ ما نوى',
    narrator: 'عمر بن الخطاب رضي الله عنه',
    source: 'صحيح البخاري، حديث ١',
    grading: 'صحيح',
    note: 'أول حديث في صحيح البخاري',
  },
  {
    id: 'bukhari-6018',
    text: 'من كان يؤمن بالله واليوم الآخر فليقل خيرًا أو ليصمت',
    narrator: 'أبو هريرة رضي الله عنه',
    source: 'صحيح البخاري، حديث ٦٠١٨',
    grading: 'صحيح',
  },
  {
    id: 'bukhari-10',
    text: 'المسلم من سلم المسلمون من لسانه ويده، والمهاجر من هجر ما نهى الله عنه',
    narrator: 'عبد الله بن عمرو رضي الله عنهما',
    source: 'صحيح البخاري، حديث ١٠',
    grading: 'صحيح',
  },
  {
    id: 'bukhari-13',
    text: 'لا يؤمن أحدكم حتى يحب لأخيه ما يحب لنفسه',
    narrator: 'أنس بن مالك رضي الله عنه',
    source: 'صحيح البخاري، حديث ١٣',
    grading: 'صحيح',
  },
  {
    id: 'muslim-2699',
    text: 'من سلك طريقًا يلتمس فيه علمًا سهَّل الله له به طريقًا إلى الجنة',
    narrator: 'أبو هريرة رضي الله عنه',
    source: 'صحيح مسلم، حديث ٢٦٩٩',
    grading: 'صحيح',
  },
  {
    id: 'bukhari-5027',
    text: 'خيركم من تعلَّم القرآن وعلَّمه',
    narrator: 'عثمان بن عفان رضي الله عنه',
    source: 'صحيح البخاري، حديث ٥٠٢٧',
    grading: 'صحيح',
  },
  {
    id: 'bukhari-2989',
    text: 'والكلمة الطيبة صدقة',
    narrator: 'أبو هريرة رضي الله عنه',
    source: 'صحيح البخاري، حديث ٢٩٨٩',
    grading: 'صحيح',
    note: 'من حديث طويل في أبواب الصدقات، وهذا طرفه',
  },
  {
    id: 'bukhari-5353',
    text: 'الساعي على الأرملة والمسكين كالمجاهد في سبيل الله',
    narrator: 'أبو هريرة رضي الله عنه',
    source: 'صحيح البخاري، حديث ٥٣٥٣',
    grading: 'صحيح',
  },
  {
    id: 'muslim-804',
    text: 'اقرؤوا القرآن فإنه يأتي يوم القيامة شفيعًا لأصحابه',
    narrator: 'أبو أمامة الباهلي رضي الله عنه',
    source: 'صحيح مسلم، حديث ٨٠٤',
    grading: 'صحيح',
  },
];

/** Deterministic index from a day key, so the same day always shows the same hadith. */
export function hadithIndex(dayKey: string): number {
  let hash = 0;
  for (let i = 0; i < dayKey.length; i++) hash = (hash * 31 + dayKey.charCodeAt(i)) % 100003;
  return hash % HADITHS.length;
}

export function hadithForDay(dayKey: string): Hadith {
  return HADITHS[hadithIndex(dayKey)];
}
