# Phase 6: content verification (CONTENT-02, 04, 05, 06, 07)

Docs only. No app text, data or code was changed. Branch docs/phase-6-content-verification (from fix/phase-5-download-queue). Checked on 2026-11-28 against live sources. "Verified" means matched against the named external source by a script, not reviewed by a scholar and not tested on a device.

## CONTENT-02 Tafsir gaps: they are grouped entries, not missing text (one ayah excepted)
Method: for every ayah with no own entry, compare the app's fallback text (nearest earlier entry, what `entryFor` shows) with the source.
- Muyassar (958 gap ayahs): checked each against api.quran.com tafsir resource 16 (ar-tafsir-muyassar). 958 of 958: the source returns one text for a group of ayahs that includes the earlier entry's ayah, and the text equals the app's fallback text (whitespace and HTML ignored).
- Wasit (128 gap ayahs): same check against resource 93 (Al-Tafsir al-Wasit, Tantawi). 128 of 128 match. The 128 equals the 128 "empty" ayahs in manifest.json.
- Muntakhab (419 gap ayahs): no public API was found for it, so the check is internal. Entry text starts with the ayah numbers it covers (for example "4 -, 5, 6 - ..."). 418 of 419 gap ayahs are listed in the header of the nearest earlier entry. One is not: 17:95 (entry 94 does not mention it). It may be missing in the source file. Source book not checked, so UNKNOWN whether the original has it.
- Meaning for users: the "the source explained this ayah together with the previous one (ayah N)" notice in TafsirSheet is accurate for 1,504 of 1,505 gap ayahs. 17:95 in Muntakhab would show ayah 94's text with the same notice, which is wrong for that one ayah.
- Not verified: that the Muntakhab, Wasit, Muyassar files equal the upstream text for the ayahs that do have entries (only gap ayahs were compared). Muntakhab and Wasit origin files are still unknown (see Phase 2 DATA_SOURCES).
- Suggested fix (needs approval, not done): for Muntakhab 17:95 show "no separate tafsir in this edition". Optionally show "tafsir for ayahs X-Y" using the range label.
- Detail: docs/data/tafsir-gap-check.csv (1,505 rows).

## CONTENT-04 Mushaf page mapping: matches
- All 6,236 ayahs: the app's page number (pages.json) equals page_number from api.quran.com verses/by_page for pages 1 to 604. 0 mismatches. Juz number per ayah also matches (0 mismatches).
- This confirms page boundaries against quran.com's Madani 604-page data. It does not confirm that quran.com's pagination equals a specific printed edition, and no printed mushaf was used.
- Still true (CONTENT-04 description): lines are re-flowed in the app font, so a page does not look like the printed page and line breaks differ. The app and any store listing should say so. Left as UNKNOWN: license of any glyph font for page-accurate rendering.

## CONTENT-05 Hijri date: matches Umm al-Qura, not Egyptian sighting
- The app uses the device Intl calendar islamic-umalqura. Compared 31 dates (every 14 days from 2026-11-01 for about a year) with aladhan.com gToH, method HJCoSA (reported by the API itself). 31 of 31 identical. 2026-11-28 is 18 Jumada II 1448 in both.
- Dates the Intl calendar gives (Umm al-Qura, not an announcement): 1 Ramadan 1448 = Mon 2027-02-08, 1 Shawwal 1448 = Tue 2027-03-09.
- Not verified: Egyptian Dar al-Ifta dates. Its month starts are by sighting and can differ by a day from Umm al-Qura. The app already has a manual day offset. Ramadan and Eid dates must be confirmed each year from the authority the user follows.

## CONTENT-06 Occasions and fasting days: rules checked, dates and rulings partly UNKNOWN
Hadith rulings found on dorar.net (API) for the fasting items; this is the quoted ruling of the named scholar, no own judgement:
- White days (13, 14, 15 of the hijri month), "أمر بصيام البيض": Ibn Hibban in Sahih Ibn Hibban 3651, Shuaib al-Arnaut "sahih" (takhrij of Ibn Hibban 3651); other narration "hasan li-ghayrihi" (Arnaut, Musnad 17514); another narration of the same topic graded "da'if" by al-Albani (Da'if al-Nasa'i 2430). Fasting three days of each month: Albani "sahih" (Sahih al-Jami 3850).
- Monday and Thursday: Tirmidhi 747 "hasan gharib"; al-Mundhiri "isnad sahih or hasan or close to it".
- Day of Arafah: Muslim 1162 and Albani Sahih al-Jami 3853 "sahih". The app note "fasting for non-pilgrims" has no source in this check: the hajj exception was not looked up, so UNKNOWN.
- Ashura (10 Muharram): Albani, Sahih al-Tirmidhi 752 "sahih".
- Mid-Sha'ban (15 Sha'ban) night: the hadith on God's looking at creation has mixed rulings on dorar: Ibn al-Jawzi "la yasihh", al-Dhahabi marks a weak narrator, Albani (Sahih Ibn Majah 1148) "hasan", al-Mundhiri "isnad sahih or hasan or close". Scholars differ. Needs a scholar's decision on whether the app lists it, and how.
- Laylat al-Qadr: dorar confirms the order to look for it in the last ten nights (Bukhari 6991 "sahih"). The app labels 27 Ramadan "the likely one" (المرجّحة). The 27th specifically was not checked, UNKNOWN.
- Mawlid (12 Rabi I) and Isra and Mi'raj (27 Rajab): the dates and any ruling on marking them were not verified here, UNKNOWN. Needs the owner's or a scholar's decision. The app only lists them as dates.
- Code check: occasions are matched to hijri day and month from the Umm al-Qura calendar plus offset; white days are days 13 to 15. That logic reads correctly, but no unit test exists for it (not added: docs only).

## CONTENT-07 Audio files: exist and match host listing; identity of voice not verified
- everyayah.com recitations.js: ayahCount per surah equals the app's ayah counts (114 of 114).
- HEAD requests for 1,056 files (first, second and last ayah of every surah per reciter, plus all ayahs of surahs 1, 112, 113, 114): all HTTP 200, audio/mpeg, none under 5 KB. Not a full check of all 18,708 files.
- Folder to reciter: Minshawy_Murattal_128kbps is listed as "Minshawy Murattal", Husary_128kbps as "Husary", Abdul_Basit_Murattal_192kbps as "Abdul Basit Murattal". The host's labels agree with the app's Arabic names. No file was listened to, so UNKNOWN whether each voice is that reciter, and the host's license for these recordings was not recorded (see DATA_SOURCES).
- Bismillah: everyayah file 001001 is Al-Fatiha's first ayah (bismillah). The app has no separate bismillah file or display before other surahs, so playback and text start at ayah 1 of each surah. Left as is.

## Owner decisions
1. Muntakhab 17:95 handling (see CONTENT-02).
2. Mid-Sha'ban, Mawlid, Isra and Mi'raj, Laylat al-Qadr 27th: keep, label, or remove from the occasions list. Scholar input.
3. Which authority for hijri dates (Umm al-Qura or Egyptian Dar al-Ifta) and who confirms Ramadan and Eid each year.
4. Someone to listen to a sample of each reciter's files.
