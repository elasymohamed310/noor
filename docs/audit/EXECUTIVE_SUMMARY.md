# NOOR - Phase 0 Executive Summary

> **تاريخي (2026-11-28):** كُتب هذا التقرير في تدقيق المرحلة 0 على `main` قبل شغل المصحف والختمة. لا يوصف الفرع الحالي `feat/mushaf-layout-khatma` @ `078115f`؛ الحالة الحيّة في `docs/FEATURE_STATUS.md` والخطة في `docs/PRODUCT_ROADMAP.md`. لم يُحذف أي محتوى من التقرير الأصلي.

## A. Critical issues requiring immediate attention
None confirmed. Risks that could prove critical once tested on a real phone: prayer notifications not firing (TECH-02, 03, 04).

## B. Important issues requiring repair
- TECH-01 daily counters reset at UTC midnight (wrong day boundary in Egypt).
- TECH-02 notifications stop after 14 days if the app is not opened.
- TECH-03 / TECH-04 exact alarms and MIUI battery/autostart (device-only).
- TECH-06 no location permission in the APK, so "use my location" probably fails.
- CONTENT-01 adhkar carry no sources or grading.
- CONTENT-03 / SEC-03 unknown source and license for Quran text, tafsir, adhkar and the Tobar adhan.
- Medium: TECH-05, 07, 08, 10, 11, 13, 14, 17, CONTENT-02, CONTENT-04, SEC-01, SEC-02.

## C. Improvements recommended before expansion
Run tests in CI, version the `android/` folder, retry downloads, background audio and media session, dependency upgrades, remove the unused dependency, privacy policy and disclosure, CSP, `allowBackup`, release signing, tafsir gap display, mushaf print comparison.

## D. Features already working and requiring preservation
Verified by this audit: Quran text (114 surahs, 6,236 ayahs, order and counts exact; text matches the reference edition at every non-first ayah and at letter level for all ayahs), 604-page and juz mapping (consistent, each ayah on exactly one page), tafsir file structure (114 files each, no empty or out-of-range entries), Arabic search normalization, prayer schedule builder, khatma streak logic, build and 17 unit tests, secret-free repository, no tracking, CI that builds the APK and deploys the site.

## E. Features requiring further verification
On a physical device: notifications and adhan while closed and after reboot, exact-alarm permission, MIUI behaviour, location, background and offline audio, compass, share sheet, upgrade over old APK, performance on long surahs.
Against sources: prayer times vs an authority, Hijri date vs Dar al-Ifta, page mapping vs printed mushaf, adhkar wording and sources, tafsir grouping and mapping, occasion and fasting rules, reciter-folder mapping, licenses.
