# Adhkar verification (Phase 2b)

Branch: docs/phase-2b-adhkar-verification. This file started as docs only. `public/data/adhkar.json` was left untouched until the owner's 2026-12-07 decision; see the resolution pass at the end for the one character that changed.

## Owner's criteria (2026-11-28, WhatsApp 4:35 PM)
All 97 adhkar must be checked for authenticity. Accepted: sahih, hasan, hasan li-ghayrihi. Anything weaker must be flagged. Adhkar text is not changed by this phase.

## Method and honest limits
- Source: the Dorar al-Saniyya hadith encyclopedia (dorar.net). For each item, the item's wording was searched, and the rulings dorar shows (grader, book, page/number, ruling text) were recorded verbatim in `docs/data/adhkar-sources-worksheet.csv`, column `graded_by`.
- Matching the app's wording to a hadith was done by text overlap plus my reading of the results. It is NOT a scholar's review. Treat each row as "evidence found", and confirm the FAIL, DISPUTED, PARTIAL and UNKNOWN rows against the printed books before changing anything.
- The grader named is the one dorar shows (mostly al-Albani, Shuaib al-Arna'ut, Ibn Baz, al-Nawawi, Ibn Hajar, al-Tirmidhi, or inclusion in Bukhari/Muslim, shown by dorar as [sahih]). No edition/page of a printed Hisn al-Muslim was used. The edition column is the dorar site, not a printed edition.
- Nothing was filled from memory. Anything not found is UNKNOWN.
- Quran verses: a hadith grade does not apply to the verse text. The attached virtue or practice is cited where found.

## Results (97 items)
- PASS (80): at least one cited grader gives sahih/hasan (or the hadith is in Bukhari/Muslim) and no cited Albani weak ruling.
- QURAN (7): 01-01, 01-02, 02-05, 02-06, 03-02, 03-03, 04-04
- FAIL under the owner's grades (4): 01-06, 01-09, 01-15, 06-03
- DISPUTED (4): 01-07, 01-08, 06-05, 08-03 (graders disagree, details in the worksheet)
- PARTIAL (2): 01-24, 06-04 (part of the item is grounded, part is not)
- UNKNOWN: none after the second pass. Every item has at least one dorar ruling or is a Quran verse.

### Items to flag to the owner
- 01-06 (ashhaduka, Abu Dawud 5078): Albani weak. Ibn Baz grades a close version hasan.
- 01-09 (hasbiya Allah, 7x): Albani weak/munkar as a Prophetic hadith. Ibn Baz: authentic as a saying of Abu al-Darda (mawquf).
- 01-15 (asbahna wa asbah al-mulk lillahi rabb al-alamin): Albani and Shuaib weak (Abu Dawud 5084). Ibn al-Qayyim hasan.
- 06-03 (bismillah walajna): Albani weak (Abu Dawud 5096). Ibn Baz hasan.
- 01-07, 01-08, 06-05, 08-03: graders disagree (06-05: Albani retracted part of his sahih grading; 08-03: Tirmidhi gharib, Mundhiri/Dumyati hasan, Ibn Baz/Ibn Rajab weak).
- 01-24: the "10 times morning and evening" count not grounded.
- 06-04: right-foot part not grounded. 05-10: app wording may be composite, not compared word by word.

## Adhan (owner statement)
On 2026-11-28 (4:35 PM) the owner said the adhan is an ordinary general-public adhan that needs no license. This is recorded as the owner's statement, not as proof. See docs/DATA_SOURCES.md.

## Resolution pass (2026-12-07) — owner decision "خدها من اي موقع موثوق"

Sources actually read for this pass (nothing filled from memory):
- Dorar al-Saniyya hadith encyclopedia, via its public JSON endpoint
  `https://dorar.net/dorar_api.json?skey=<query>` (the HTML search pages answer
  Cloudflare 403 to this environment; the API does not).
- IslamWeb fatwas: `https://www.islamweb.net/ar/fatwa/34520/`, `/126233/`.
- Hisn al-Muslim, Sa'id b. Ali b. Wahf al-Qahtani, full text as published by the
  Haramain publication site: `https://risala.prh.gov.sa/ar/content/51`.
  The wording of every item below was matched word for word against it.

| id | wording vs published | reference | quoted rulings | status now |
| --- | --- | --- | --- | --- |
| 01-06 | matches Hisn al-Muslim 106 exactly | Abu Dawud 5069 | al-Albani "ضعيف"; Shuaib "حسن"; Ibn Baz "حسن ولا بأس به"; al-Nawawi "إسناده جيد"; al-Mundhiri "لا ينزل عن درجة الحسن"; IslamWeb 34520 "فالحديث حسنٌ... وجوّد إسناده النووي" | disputed |
| 01-07 | matches Hisn al-Muslim 108 | Hisn al-Muslim 108 | al-Albani (Kanz 26) "إسناده ضعيف"; Ibn Hajar "حسن"; Ibn Baz "إسناده حسن"; al-Mundhiri "إسناده صحيح أو حسن أو ما قاربهما"; Shuaib "فيه عبدالله بن عنبسة لم يوثقه غير ابن حبان" | disputed |
| 01-08 | matches Hisn al-Muslim 109 exactly | Abu Dawud 5090 | al-Albani (Sahih Abi Dawud 5090) "إسناده حسن"; Shuaib "إسناده حسن في المتابعات والشواهد"; Ibn Hajar "حسن وله شاهد"; Ibn Baz "إسناده حسن"; al-Nasa'i "فيه جعفر بن ميمون، ليس بالقوي" | **hasan — resolved** |
| 01-09 | matches Hisn al-Muslim 110 | Abu Dawud 5081, mawquf on Abu al-Darda | IslamWeb 126233: "رواه ابن السني مرفوعاً وأبو داود موقوفاً... صحح إسناده شعيب الأرنؤوط"; Shuaib "رجاله ثقات، وفي متنه زيادة منكرة"; Ibn Baz "موقوف إسناده جيد"; al-Mundhiri "لا ينزل عن درجة الحسن" | disputed, and it is a saying of Abu al-Darda, not a Prophetic hadith |
| 01-15 | matches Hisn al-Muslim 118 exactly | Abu Dawud 5084 | al-Albani "ضعيف" (Da'if 5084, Silsila 5606); Shuaib "إسناده ضعيف"; Ibn Hajar "غريب"; al-Nawawi "رواه أبو داود بإسناد ولم يضعفه" | disputed (most cited graders weaken it) |
| 06-03 | matches Hisn al-Muslim 28 exactly | Abu Dawud 5096 | al-Albani "ضعيف" / "منقطع"; Ibn Hajar "حسن كما قال في المقدمة"; Ibn Baz "إسناده حسن"; al-Munawi "فيه محمد بن إسماعيل بن عياش وأبوه وفيهما مقال" | disputed |
| 06-05 | matches Hisn al-Muslim 39 exactly; it is the **masjid-exit** dhikr | Muslim 713, Ibn Majah 633 | Muslim 713 "وإذا خرج فليقل: اللهم إني أسألك من فضلك"; al-Albani (Sahih al-Nasa'i 728) "صحيح"; Ibn Baz "[ثابت]"; Ibn Muflih "رجاله ثقات" | **hasan — resolved** |
| 08-03 | matches the market-entry dhikr; one broken diacritic fixed ("لاِ" → "لَا") | Tirmidhi 3428 | al-Tirmidhi "غريب"; al-Hakim silent approval; al-Mundhiri "إسناده متصل حسن"; al-Dumyati "إسناده حسن"; Ibn al-Qayyim "معلول"; Ibn Rajab "في إسناده ضعف"; Ibn Baz "ضعيف"; Ibn Uthaymin "ضعيف" | weakened |

What changed in the app:
- `src/lib/adhkarRulings.ts` now carries, per item, where the wording is
  published plus the quoted grading of each grader with its book and number.
  The adhkar screen shows the summary line, the references, and the quotes.
- `public/data/adhkar.json`: one character fixed in 08-03, "لاِ يَمُوتُ" to
  "لَا يَمُوتُ", to match the published wording. No other text was touched.
- The section label "(مصدرها قيد التوثيق)" was **not** changed: every affected
  section still contains at least one disputed item, so no section is fully
  verified yet.
