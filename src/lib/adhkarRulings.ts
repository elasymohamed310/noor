/**
 * Per-item hadith evidence for the adhkar that were unresolved (weak, or
 * disputed between graders). Every string below is quoted from a published
 * source that was actually read; nothing here is my own ruling, and the adhkar
 * text itself is never changed by this module.
 *
 * Sources used (2026-12-07):
 * - Dorar al-Saniyya (dorar.net) hadith encyclopedia, via its public API:
 *   https://dorar.net/dorar_api.json?skey=<query>
 * - IslamWeb fatwas: https://www.islamweb.net/ar/fatwa/<id>/
 * - Hisn al-Muslim, Sa'id b. Ali b. Wahf al-Qahtani, full text as published by
 *   the Haramain publication site: https://risala.prh.gov.sa/ar/content/51
 *
 * `status` is a summary of the quoted rulings, not a new ruling:
 * - 'hasan': the cited graders accept the wording (sahih/hasan), none of the
 *   cited graders weakens the wording shown in the app.
 * - 'disputed': the cited published sources disagree with each other.
 * - 'weakened': the majority of the cited graders weaken it.
 *
 * Key: `${sectionIndex}:${itemIndex}`, both 0-based as in public/data/adhkar.json.
 */
export type AdhkarStatus = 'hasan' | 'disputed' | 'weakened';

export interface AdhkarRuling {
  /** the grader or body whose words are quoted */
  who: string;
  /** book + number, or fatwa id, where the words appear */
  source: string;
  /** the grading or ruling, quoted */
  verdict: string;
}

export interface AdhkarNote {
  status: AdhkarStatus;
  /** the graders' words in one line, shown without expanding */
  summary: string;
  /** where the wording itself is published */
  refs: string[];
  rulings: AdhkarRuling[];
  /** an honest caveat about the wording, when one applies */
  caveat?: string;
  /** shown next to the status, always visible: how the wording is attributed */
  attribution?: string;
}

/** worksheet id (1-based "section-item") -> note */
const BY_WORKSHEET_ID: Record<string, AdhkarNote> = {
  '01-06': {
    summary: 'حسن عند الأرناؤوط وابن باز والنووي والمنذري — وضعيف عند الألباني',
    status: 'disputed',
    refs: ['سنن أبي داود ٥٠٦٩', 'حصن المسلم ١٠٦'],
    rulings: [
      { who: 'الألباني', source: 'ضعيف أبي داود ٥٠٦٩، والسلسلة الضعيفة ١٠٤١', verdict: 'ضعيف' },
      { who: 'شعيب الأرناؤوط', source: 'تخريج سنن أبي داود ٥٠٦٩', verdict: 'حسن' },
      { who: 'ابن باز', source: 'فتاوى نور على الدرب ٣٤/٣٠٨', verdict: 'حسن ولا بأس به' },
      { who: 'النووي', source: 'الأذكار ١١٠', verdict: 'إسناده جيد' },
      {
        who: 'المنذري',
        source: 'الترغيب والترهيب ١/٣٠٧',
        verdict: 'لا ينزل عن درجة الحسن وقد يكون على شرط الصحيحين أو أحدهما',
      },
      {
        who: 'إسلام ويب',
        source: 'فتوى ٣٤٥٢٠',
        verdict:
          'فالحديث حسنٌ، حسنه ابن القيم في زاد المعاد والضياء المقدسي في المختارة، والحافظ ابن حجر، وجوّد إسناده النووي',
      },
    ],
  },
  '01-07': {
    summary: 'حسن عند ابن حجر وابن باز والمنذري — وضعيف عند الألباني',
    status: 'disputed',
    refs: ['حصن المسلم ١٠٨'],
    rulings: [
      { who: 'الألباني', source: 'الكلم الطيب ٢٦', verdict: 'إسناده ضعيف' },
      {
        who: 'شعيب الأرناؤوط',
        source: 'تخريج زاد المعاد ٢/٣٣٩',
        verdict: 'فيه عبدالله بن عنبسة لم يوثقه غير ابن حبان',
      },
      { who: 'ابن حبان', source: 'صحيح ابن حبان ٨٦١', verdict: 'أخرجه في صحيحه' },
      { who: 'ابن حجر العسقلاني', source: 'نتائج الأفكار ٢/٣٨٠', verdict: 'حسن' },
      { who: 'ابن باز', source: 'مجموع فتاوى ابن باز ٢٦/٣٠', verdict: 'إسناده حسن' },
      {
        who: 'المنذري',
        source: 'الترغيب والترهيب ١/٣٠٩',
        verdict: 'إسناده صحيح أو حسن أو ما قاربهما',
      },
    ],
  },
  '01-08': {
    summary: 'حسن عند الألباني وابن حجر وابن باز والأرناؤوط',
    status: 'hasan',
    refs: ['سنن أبي داود ٥٠٩٠', 'حصن المسلم ١٠٩'],
    rulings: [
      { who: 'الألباني', source: 'صحيح أبي داود ٥٠٩٠', verdict: 'إسناده حسن' },
      {
        who: 'شعيب الأرناؤوط',
        source: 'تخريج المسند ٢٠٤٣٠',
        verdict: 'إسناده حسن في المتابعات والشواهد',
      },
      { who: 'ابن حجر العسقلاني', source: 'نتائج الأفكار ٢/٣٨٩', verdict: 'حسن وله شاهد' },
      { who: 'ابن باز', source: 'مجموع فتاوى ابن باز ٢٦/٣٣', verdict: 'إسناده حسن' },
      {
        who: 'النسائي',
        source: 'السنن الكبرى ١٠٣٣٢',
        verdict: 'فيه جعفر بن ميمون، ليس بالقوي',
      },
    ],
  },
  '01-09': {
    summary: 'موقوف على أبي الدرداء — حسّنه المنذري، وقال الأرناؤوط: في متنه زيادة منكرة',
    status: 'disputed',
    refs: ['سنن أبي داود ٥٠٨١ — موقوفًا على أبي الدرداء', 'حصن المسلم ١١٠'],
    rulings: [
      {
        who: 'إسلام ويب',
        source: 'فتوى ١٢٦٢٣٣',
        verdict:
          'رواه ابن السني مرفوعاً وأبو داود موقوفاً بلفظ: من قال حين يصبح وحين يمسي: حسبي الله لا إله إلا هو، عليه توكلت وهو رب العرش العظيم... سبع مرات كفاه الله ما أهمه، صحح إسناده شعيب الأرنؤوط في تحقيق زاد المعاد',
      },
      {
        who: 'شعيب الأرناؤوط',
        source: 'تخريج سنن أبي داود ٥٠٨١',
        verdict: 'رجاله ثقات، وفي متنه زيادة منكرة',
      },
      {
        who: 'المنذري',
        source: 'الترغيب والترهيب ١/٣٠٧',
        verdict: 'لا ينزل عن درجة الحسن وقد يكون على شرط الصحيحين أو أحدهما',
      },
      { who: 'ابن باز', source: 'مجموع فتاوى ابن باز ٩/٢٩٤', verdict: 'موقوف إسناده جيد' },
    ],
    attribution: 'أثر موقوف على أبي الدرداء رضي الله عنه، مش حديث نبوي',
    caveat: 'يعني ده كلام صحابي، مش كلام النبي ﷺ، والنص زي ما هو.',
  },
  '01-15': {
    summary: 'ضعيف عند الألباني والأرناؤوط — وقال النووي: رواه أبو داود بإسناد ولم يضعفه',
    status: 'disputed',
    refs: ['سنن أبي داود ٥٠٨٤', 'حصن المسلم ١١٨'],
    rulings: [
      { who: 'الألباني', source: 'ضعيف أبي داود ٥٠٨٤، والسلسلة الضعيفة ٥٦٠٦', verdict: 'ضعيف' },
      { who: 'شعيب الأرناؤوط', source: 'تخريج سنن أبي داود ٥٠٨٤', verdict: 'إسناده ضعيف' },
      { who: 'ابن حجر العسقلاني', source: 'الفتوحات الربانية ٣/١١٥', verdict: 'غريب' },
      {
        who: 'النووي',
        source: 'نقلًا عن مرقاة المفاتيح ٤/٤٨٠٨',
        verdict: 'رواه أبو داود بإسناد ولم يضعفه',
      },
    ],
  },
  '06-03': {
    summary: 'ضعيف عند الألباني — وحسن عند ابن حجر وابن باز',
    status: 'disputed',
    refs: ['سنن أبي داود ٥٠٩٦', 'حصن المسلم ٢٨'],
    rulings: [
      { who: 'الألباني', source: 'ضعيف أبي داود ٥٠٩٦، والكلم الطيب ٦٢', verdict: 'ضعيف، وقال في الكلم الطيب: منقطع' },
      { who: 'ابن حجر العسقلاني', source: 'هداية الرواة ٣/١٣', verdict: 'حسن كما قال في المقدمة' },
      { who: 'ابن باز', source: 'مجموع فتاوى ابن باز ٢٦/٣٥', verdict: 'إسناده حسن' },
      {
        who: 'المناوي',
        source: 'كشف المناهج والتناقيح ٢/٣٣٠',
        verdict: 'في إسناده محمد بن إسماعيل بن عياش وأبوه وفيهما مقال',
      },
    ],
  },
  '06-05': {
    summary: 'صحيح — أصله في صحيح مسلم ٧١٣، وصححه الألباني',
    status: 'hasan',
    refs: ['صحيح مسلم ٧١٣', 'سنن ابن ماجه ٦٣٣', 'حصن المسلم ٣٩'],
    rulings: [
      {
        who: 'مسلم',
        source: 'صحيح مسلم ٧١٣',
        verdict:
          'إذا دخل أحدكم المسجد فليقل: اللهم افتح لي أبواب رحمتك، وإذا خرج فليقل: اللهم إني أسألك من فضلك',
      },
      { who: 'الألباني', source: 'صحيح النسائي ٧٢٨', verdict: 'صحيح' },
      {
        who: 'ابن باز',
        source: 'مجموع الشروح الفقهية ١٢٤/٣',
        verdict: 'بسم الله والصلاة والسلام على رسول الله، اللهم إني أسألك من فضلك... ثابت',
      },
      { who: 'ابن مفلح', source: 'الآداب الشرعية ٣/٣٩٩', verdict: 'رجاله ثقات' },
    ],
    caveat: 'ده دعاء الخروج من المسجد (يبدأ بالرجل اليسرى)، زي ما هو في حصن المسلم ٣٩.',
  },
  '08-03': {
    summary: 'ضعيف عند ابن باز وابن عثيمين وابن رجب وابن القيم — وحسن عند المنذري والدمياطي',
    status: 'weakened',
    refs: ['سنن الترمذي ٣٤٢٨ — دعاء دخول السوق'],
    rulings: [
      { who: 'الترمذي', source: 'سنن الترمذي ٣٤٢٨', verdict: 'غريب' },
      {
        who: 'الحاكم',
        source: 'المستدرك ٢٠٠٠',
        verdict: 'سكت عنه وقال في المقدمة: رواته ثقات احتج بمثله الشيخان أو أحدهما',
      },
      {
        who: 'المنذري',
        source: 'الترغيب والترهيب ٣/٧',
        verdict: 'إسناده متصل حسن ورواته ثقات أثبات وفي أزهر بن سنان خلاف',
      },
      { who: 'الدمياطي', source: 'المتجر الرابح ٢٣٣', verdict: 'إسناده حسن' },
      { who: 'ابن القيم', source: 'المنار المنيف ٣٣', verdict: 'معلول' },
      { who: 'ابن رجب', source: 'جامع العلوم والحكم ٢/٣١٥', verdict: 'في إسناده ضعف' },
      { who: 'ابن باز', source: 'مجموع تفسير ابن باز ٣/٥٠٩', verdict: 'ضعيف' },
      { who: 'ابن عثيمين', source: 'لقاء الباب المفتوح ٧/٣٥١', verdict: 'ضعيف' },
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

/**
 * Quoted note on acting on a weak hadith in acts of virtue. Not our ruling:
 * the conditions and the source are quoted from a published fatwa.
 */
export const WEAK_IN_VIRTUES = {
  lead: 'الراجح جواز العمل بالحديث الضعيف في فضائل الأعمال بشروط',
  conditions: [
    'أن يكون ذلك في فضائل الأعمال',
    'أن يكون العمل مندرجًا تحت أصل معمول به',
    'أن لا يكون الحديث شديد الضعف',
    'أن لا يعتقد عند العمل به ثبوته، بل يعتقد صاحبه الاحتياط',
  ],
  source: 'إسلام ويب، فتوى ١٩٨٢٦، نقلًا عن ابن تيمية',
};
