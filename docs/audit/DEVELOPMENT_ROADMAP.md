# NOOR - Development Roadmap (proposal, nothing started)

> **تاريخي (2026-11-28):** كُتب هذا التقرير في تدقيق المرحلة 0 على `main` قبل شغل المصحف والختمة. لا يوصف الفرع الحالي `feat/mushaf-layout-khatma` @ `078115f`؛ الحالة الحيّة في `docs/FEATURE_STATUS.md` والخطة في `docs/PRODUCT_ROADMAP.md`. لم يُحذف أي محتوى من التقرير الأصلي.

No work below starts until the owner approves it. Each phase is a separate branch with tests and a PR. Main is not changed directly.

## Phase 1 - Protect and verify (before any new feature)
1. Owner installs the APK on the Redmi Note 11S and runs the device checklist in TEST_RESULTS.md (notifications, adhan, location, audio, offline). Results decide the real severity of TECH-02/03/04/06.
2. Fix TECH-01 (local-day keys) with a migration and tests.
3. Notification reliability: TECH-02, 03, 04, 05 (longer horizon, atomic re-plan, error display, "test notification" button, exact-alarm warning, MIUI guide).
4. Add the location permission or plugin (TECH-06).
5. CI: run tsc and tests before deploy (TECH-11). Version `android/` (TECH-10).

## Phase 2 - Content integrity
1. `DATA_SOURCES.md` with edition, URL, license, checksum for every data file and the adhan (CONTENT-03, SEC-03).
2. Adhkar source field and grading from named books (CONTENT-01), reviewed by someone with knowledge.
3. Tafsir gap handling: grouped-ayah display or "not available" (CONTENT-02).
4. Compare page mapping with a printed Madina mushaf for a sample of pages (CONTENT-04).
5. Decide the adhan: licensed recording or user-supplied permission.

## Phase 3 - Robustness
Download retries (TECH-08), cache naming and offline audio test (TECH-17), background playback and MediaSession (TECH-07), dependency upgrades (TECH-14), remove unused dependency (TECH-12).

## Phase 4 - Release preparation
Release keystore outside git, AAB, versioning, privacy policy and Play data-safety form, geocoding disclosure or replacement (SEC-02), `allowBackup` decision, CSP.

## Phase 5 - Expansion (only after the above)
Madina-glyph mushaf (needs font license), page-view parity with surah view, auto-marking khatma from reading position, daily portions, widgets.

## Preserve while changing
Offline reading, 114-surah text, 604-page mapping, tafsir editions, prayer methods and adjustments, bookmarks, khatma data, download cache, app id `com.noor.app`, stored settings (`noor-settings`, version 4: any store change needs a migration).
