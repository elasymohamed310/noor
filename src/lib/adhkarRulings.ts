/**
 * One short line of hadith status for the eight adhkar that were unresolved,
 * with the classical scholars' own words behind it.
 *
 * Rules this file follows:
 * - Only classical scholars are named (النووي، ابن حجر، الترمذي، الحاكم، المناوي،
 *   أبو داود). No contemporary grader appears anywhere.
 * - Nothing here is our ruling: each `quotes` entry is the scholar's words with
 *   the book and the page it was read in.
 * - Where the classical scholars genuinely disagree, the line says فيه خلاف and
 *   names both sides; it never flattens them into one verdict.
 * - The adhkar text itself is never changed by this module.
 *
 * Sources read (2026-12-07), all through the printed texts on المكتبة الشاملة:
 * - النووي، الأذكار، ط. مستو (shamela book 13566) وط. الأرنؤوط (book 1956)
 * - ابن حجر، نتائج الأفكار في تخريج أحاديث الأذكار (book 30108)
 * - المناوي، كشف المناهج والتنقيح (book 17063)
 * - الترمذي، السنن، ط. الرسالة (book 1363)
 * - دار الإفتاء المصرية، فتوى 22492 (قاعدة العمل بالضعيف في الفضائل)
 *
 * Key: `${sectionIndex}:${itemIndex}`, both 0-based as in public/data/adhkar.json.
 */

export interface AdhkarQuote {
  /** the classical scholar whose words are quoted */
  who: string;
  /** book + page, or the printed place, where those words appear */
  source: string;
  /** the words themselves, quoted */
  verdict: string;
}

export interface AdhkarNote {
  /** the one-word status shown on the line: صحيح / حسن / فيه خلاف / موقوف */
  verdict: string;
  /** second clause on the same line: which way it leans and why, when it does */
  lean?: string;
  /** where the wording itself is published */
  refs: string[];
  /** classical quotes, shown when the line is expanded */
  quotes: AdhkarQuote[];
  /** a short note about the wording, when one applies */
  caveat?: string;
}

const BY_WORKSHEET_ID: Record<string, AdhkarNote> = {
  '01-06': {
    verdict: 'حديث حسن',
    refs: ['سنن أبي داود ٥٠٦٩', 'حصن المسلم ١٠٦'],
    quotes: [
      {
        who: 'النووي',
        source: 'الأذكار، باب ما يقال عند الصباح وعند المساء، ص١٥١',
        verdict: 'وروينا في سنن أبي داود بإسناد جيد لم يضعفه، عن أنس',
      },
      {
        who: 'الحاكم',
        source: 'المستدرك، نقلًا عن الأذكار ص١٥١',
        verdict: 'حديث صحيح الإسناد',
      },
      {
        who: 'ابن حجر',
        source: 'نتائج الأفكار ٢/٣٧٨',
        verdict: 'وقد وجدت له أيضاً شاهداً عن أبي سعيد عند الطبراني في الدعاء، وكأنه لم يستحضر طريق مكحول',
      },
    ],
  },
  '01-07': {
    verdict: 'حديث حسن',
    refs: ['سنن أبي داود ٥٠٧٣', 'حصن المسلم ١٠٨'],
    quotes: [
      {
        who: 'النووي',
        source: 'الأذكار ص١٥٢',
        verdict: 'وروينا في سنن أبي داود بإسناد لم يضعفه، عن عبد الله بن غنام',
      },
      {
        who: 'ابن حجر',
        source: 'نتائج الأفكار ٢/٣٨٠',
        verdict: 'هذا حديث حسن، أخرجه النسائي في الكبرى عن عمرو بن منصور عن القعني',
      },
    ],
  },
  '01-08': {
    verdict: 'حديث حسن',
    refs: ['سنن أبي داود ٥٠٩٠', 'حصن المسلم ١٠٩'],
    quotes: [
      {
        who: 'ابن حجر',
        source: 'نتائج الأفكار ٢/٣٩٠',
        verdict: 'هذا حديث حسن، أخرجه أبو داود والنسائي جميعاً عن العباس بن عبد العظيم العنبري',
      },
      {
        who: 'النووي',
        source: 'الأذكار ص١٥٣-١٥٤',
        verdict: 'وروينا في سنن أبي داود، عن عبد الرحمن بن أبي بكرة',
      },
    ],
  },
  '01-09': {
    verdict: 'موقوف على أبي الدرداء',
    lean: 'فيه خلاف في رفعه: النووي يرويه مرفوعاً من كتاب ابن السني، وأبو داود رواه موقوفاً',
    refs: ['سنن أبي داود ٥٠٨١ — موقوفاً على أبي الدرداء', 'حصن المسلم ١١٠'],
    quotes: [
      {
        who: 'النووي',
        source: 'الأذكار ص١٥٨-١٥٩',
        verdict: 'وروينا فيه، عن أبي الدرداء رضي الله عنه، عن النبي صلى الله عليه وسلم',
      },
      {
        who: 'ابن حجر',
        source: 'نتائج الأفكار ٢/٤٢٢-٤٢٤',
        verdict:
          'أخرجه ابن السني من رواية أحمد بن عبد الرزاق، عن أم الدرداء، عن أبي الدرداء… وهكذا أخرجه أبو داود في كتاب الأدب آخر السنن، فذكر الحديث غير مرفوع',
      },
    ],
    caveat: 'اللفظ اللي في التطبيق هو لفظ أبي داود الموقوف على أبي الدرداء، والنص زي ما هو.',
  },
  '01-15': {
    verdict: 'حديث فيه خلاف',
    lean:
      'الأقرب ما ذهب إليه ابن حجر: إسناده ضعيف، والنووي لم يضعه. ولفظ المساء عند أبي داود أمرٌ لا صيغة: «ثم إذا أمسى فليقل مثل ذلك»',
    refs: ['سنن أبي داود ٥٠٨٤', 'حصن المسلم ١١٨'],
    quotes: [
      {
        who: 'ابن حجر',
        source: 'نتائج الأفكار ٢/٣٨٨-٣٨٩',
        verdict:
          'هذا حديث غريب… ومحمد بن إسماعيل المذكور ضعيف، وقال أبو حاتم الرازي: لم يسمع من أبيه شيئاً. وقول الشيخ إن أبا داود لم يضعفه كأنه يريد عقب تخريجه في السنن، وإلا فقد ضعفه خارجها',
      },
      {
        who: 'النووي',
        source: 'الأذكار ص١٥٣',
        verdict: 'وروينا في سنن أبي داود، بإسناد لم يضعفه، عن أبي مالك الأشعري',
      },
    ],
  },
  '06-03': {
    verdict: 'حديث فيه خلاف',
    lean: 'النووي قال لم يضعه أبو داود، والمناوي بيّن المقال في إسناده',
    refs: ['سنن أبي داود ٥٠٩٦', 'حصن المسلم ٢٨'],
    quotes: [
      {
        who: 'النووي',
        source: 'الأذكار، باب ما يقول إذا دخل بيته، ص٢٤',
        verdict: 'وروينا في سنن أبي داود عن أبي مالك الأشعري… لم يضعه أبو داود',
      },
      {
        who: 'المناوي',
        source: 'كشف المناهج والتنقيح ٢/٣٣٠',
        verdict: 'رواه أبو داود من حديث أبي مالك الأشعري، وفي إسناده محمد بن إسماعيل بن عياش وأبوه، وفيهما مقال',
      },
    ],
  },
  '06-05': {
    verdict: 'حديث صحيح',
    refs: ['صحيح مسلم ٧١٣', 'سنن ابن ماجه ٦٣٣', 'حصن المسلم ٣٩'],
    quotes: [
      {
        who: 'النووي',
        source: 'الأذكار، باب ما يقوله عند دخول المسجد والخروج منه، ص٨٤',
        verdict:
          'رواه مسلم في صحيحه وأبو داود والنسائي وابن ماجه وغيرهم بأسانيد صحيحة… وزاد ابن السني في روايته: اللهم أعذني من الشيطان الرجيم، وروي هذه الزيادة ابن ماجه وابن خزيمة وابن حبان في صحيحيهما',
      },
    ],
    caveat: 'ده دعاء الخروج من المسجد (يبدأ بالرجل اليسرى)، زي ما هو في حصن المسلم ٣٩.',
  },
  '08-03': {
    verdict: 'حديث فيه خلاف',
    lean: 'الأقرب قبوله في الفضائل: الترمذي إنما قال غريب، والحاكم له طرق كثيرة، والنووي خرّجه بلا تضعيف',
    refs: ['سنن الترمذي ٣٤٢٨ — دعاء دخول السوق'],
    quotes: [
      {
        who: 'الترمذي',
        source: 'السنن، ط. الرسالة ٦/٥١',
        verdict: 'هذا حديث غريب… وعمرو بن دينار هذا هو شيخ بصري، وقد تكلم فيه بعض أصحاب الحديث',
      },
      {
        who: 'الحاكم',
        source: 'المستدرك، نقلًا عن الأذكار ص٤٩٠',
        verdict: 'رواه الحاكم من طرق كثيرة، وأقربها من شرائط هذا الكتاب حديث بريدة',
      },
      {
        who: 'النووي',
        source: 'الأذكار، باب ما يقول إذا دخل السوق، ط. ابن حزم ص٤٩٠',
        verdict: 'روينا في كتاب الترمذي وغيره، عن عمر بن الخطاب رضي الله عنه',
      },
    ],
    caveat: 'ده دعاء دخول السوق.',
  },
};

const NOTES: Record<string, AdhkarNote> = Object.fromEntries(
  Object.entries(BY_WORKSHEET_ID).map(([id, note]) => {
    const [s, i] = id.split('-').map(Number);
    return [`${s - 1}:${i - 1}`, note];
  }),
);

export const ADHKAR_NOTES = NOTES;

export function adhkarNote(sectionIndex: number, itemIndex: number): AdhkarNote | null {
  return NOTES[`${sectionIndex}:${itemIndex}`] ?? null;
}
