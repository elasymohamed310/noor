# NOOR - Islamic Content Integrity Audit

> **تاريخي (2026-11-28):** كُتب هذا التقرير في تدقيق المرحلة 0 على `main` قبل شغل المصحف والختمة. لا يوصف الفرع الحالي `feat/mushaf-layout-khatma` @ `078115f`؛ الحالة الحيّة في `docs/FEATURE_STATUS.md` والخطة في `docs/PRODUCT_ROADMAP.md`. لم يُحذف أي محتوى من التقرير الأصلي.

Rule followed: nothing was corrected, replaced or added. Differences are only documented. Comparison source for Quran text and page numbers: alquran.cloud `quran-uthmani` edition (https://api.alquran.cloud/v1/quran/quran-uthmani), fetched 2026-11-28. This is a machine-readable edition, not a printed mushaf. It is a consistency check, not scholarly verification.

## What was checked and the result
| Check | Method | Result |
|---|---|---|
| Surah count and order | `quran.json` surah numbers 1..114 | Pass |
| Ayah counts per surah | compared to the canonical list of 114 counts (6,236 total) | Pass, all 114 equal |
| Empty or non-Arabic ayahs | scan | None found |
| Text vs alquran.cloud | compared 6,236 ayahs at letter skeleton (diacritics, hamza and alif forms ignored) | 6,235 equal. 1:1 differs only because the reference text starts with a byte-order mark |
| Text at full diacritic level | exact string compare | 113 differ. All 113 are the first ayah of a surah where the reference prepends the bismillah (112 surahs) or a BOM (1:1). Non-first ayahs: 0 differences (6,123 of 6,123 identical) |
| Page mapping | `pages.json` built from the reference; unit test checks 604 pages and every ayah exactly once; 1:1 on p1, 2:1 on p2, 2:286 on p49, 114:6 on p604 | Consistent. Not compared with a printed Madina mushaf, so unverified against print |
| Juz mapping | same source; page 1 = juz 1, page 604 = juz 30 | Consistent with source only |
| Tafsir files | 114 files per edition, keys in range, no empty values | Pass structurally |
| Tafsir-to-ayah mapping | key range vs ayah counts; no key outside 1..n | Pass structurally. Semantic correctness (text belongs to that ayah) NOT verified |
| Adhkar sources | per-item reference fields | **None exist** (see CONTENT-01) |
| Audio metadata | 3 reciters mapped to everyayah.com folders; URL pattern `/<dir>/<SSS><AAA>.mp3` | Not fetched or played in this audit. Reciter-to-folder naming unverified |

## Issues

### CONTENT-01 Adhkar have no source or authenticity labels
- Severity: High
- Files: `public/data/adhkar.json` (97 items in 8 sections), `src/features/adhkar/AdhkarPage.tsx`, `src/types.ts` (`AdhkarItem {x, r}` has no source field)
- Description: Items carry only text `x` and repeat count `r`. No hadith collection, number or grading is stored or shown. Scan: 0 of 97 items contain a source marker. 82 items contain `((` markers from a source edition. One item has no diacritics. Section "أذكار اليوم" and "أدعية متفرقة" mixes categories whose origin is unknown. Earlier WhatsApp messages sent to the user (adhkar after Asr) cited sources, but the app data does not have them.
- Reproduce: open `adhkar.json`; no source key.
- Fix: add `src` (collection, number) and grading per item from a named book after scholar/book check; show it in the UI. Do not edit text before the source is identified.
- Risk: schema change in a static file; low app risk. High content risk if wrong sources are attached, so source each item from a printed or verified edition.

### CONTENT-02 Tafsir coverage gaps and silent fallback
- Severity: Medium
- Files: `public/data/tafsir/*`, `src/features/tafsir/useTafsir.ts` (`entryFor`), `TafsirSheet.tsx`
- Description: Ayahs with a dedicated entry: Muntakhab 5,817 of 6,236 (93.3%, matches `manifest.json`), Muyassar 5,278 (84.6%), Wasit 6,108 (97.9%; `manifest.json` also records 128 empty Wasit ayahs). Gap surahs: Muntakhab 63, Muyassar 80, Wasit 28. Largest gaps: Muyassar surah 26 (84 ayahs), 56 (52), 37 (50); Muntakhab 56 (47), 77 (35); Wasit 55 (29). The app shows the nearest earlier entry with a "not exact" marker (`entry.exact`). It is possible the sources group several ayahs into one entry (so the gap is by design); this was not verified against the source books.
- Fix: confirm against each source whether grouped; where grouped, display "tafsir for ayahs X-Y"; where truly missing, say so rather than showing an earlier ayah's text.
- Risk: users could read the explanation of a different ayah.

### CONTENT-03 Provenance and license of text sources not recorded
- Severity: High before public release
- Files: `public/data/quran.json`, `tafsir/muntakhab`, `tafsir/wasit`, `tafsir/muyassar`
- Description: Quran, Muntakhab and Wasit came from the earlier single-file app (build script `scripts/build-data.mjs`; source file not in repo). Muyassar was downloaded from quran.com (`scripts/fetch-muyassar.mjs`). No document names the original editions, publishers, riwaya/rasm or licenses. The Quran text appears to be Hafs with Uthmani spelling, matching the reference edition, but the exact edition is unknown.
- Fix: write `DATA_SOURCES.md` with edition, URL, license and checksum per file.

### CONTENT-04 Page layout is not the printed Madina mushaf
- Severity: Medium (expectation gap, not corruption)
- Files: `src/features/quran/MushafPage.tsx`
- Description: Page boundaries follow the 604-page data, but lines are re-flowed in a different font, so a page will not look like the printed page and line breaks differ. Must be described honestly in the app and Play listing. Glyph-accurate pages need a licensed font set whose license has not been checked.

### CONTENT-05 Hijri date source
- Severity: Low (needs verification)
- Files: `src/lib/hijri.ts`
- Description: Uses the device's `Intl` Umm al-Qura calendar plus a manual +/- day offset. Egyptian Dar al-Ifta can differ by a day; month starts depend on moon sighting. The home screen showed 18 Jumada II 1448 on 2026-11-28 and was not checked against an authority. Ramadan/Eid dates should be confirmed each year.

### CONTENT-06 Occasions and fasting days
- Severity: Low (needs verification)
- Files: `src/lib/occasions.ts`
- Description: 102 lines of occasions/fasting rules (white days, Mondays/Thursdays etc.). Rulings and hadith references were not reviewed.

### CONTENT-07 Audio metadata
- Severity: Low (needs verification)
- Files: `src/lib/reciters.ts`
- Description: Folder names `Minshawy_Murattal_128kbps`, `Husary_128kbps`, `Abdul_Basit_Murattal_192kbps` are assumed to match the displayed reciter names. Per-ayah files were not downloaded or listened to in this audit, and gaps such as bismillah files per surah were not checked.

## Not done
No hadith grading, no review of adhkar wording against a printed book, no tajweed or rasm check. These need a person with knowledge or a named source edition.
