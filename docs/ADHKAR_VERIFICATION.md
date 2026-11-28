# Adhkar verification (Phase 2b)

Branch: docs/phase-2b-adhkar-verification. Docs only. `public/data/adhkar.json` is NOT changed.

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
