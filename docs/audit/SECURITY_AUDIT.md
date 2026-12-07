# NOOR - Security and Privacy Audit

> **تاريخي (2026-11-28):** كُتب هذا التقرير في تدقيق المرحلة 0 على `main` قبل شغل المصحف والختمة. لا يوصف الفرع الحالي `feat/mushaf-layout-khatma` @ `078115f`؛ الحالة الحيّة في `docs/FEATURE_STATUS.md` والخطة في `docs/PRODUCT_ROADMAP.md`. لم يُحذف أي محتوى من التقرير الأصلي.

No secret values appear in this report. Method: grep of `src`, `scripts`, `public`, `.github`, config files and `git ls-files` for keys, tokens, passwords, env and keystore files; review of network calls and storage.

## Summary
No hardcoded credentials or API keys found. The only secret-like file in git is a public debug keystore. No analytics, tracking, ads or accounts. Main risks are licensing and disclosure, not leaks.

## SEC-01 Debug keystore committed
- Severity: Medium
- Files: `scripts/noor-debug.keystore`, `.github/workflows/android-debug.yml`
- Description: Added so debug APKs keep one signing identity and update over each other. Its password is the standard debug value and the file is public. Anyone can sign an APK with the same identity. It is acceptable only for debug builds shared with the owner.
- Fix: never use it for release; generate a separate release key, store it outside git (GitHub encrypted secrets or a vault). Treat debug-latest APK as test-only.
- Risk: switching signing key later forces a reinstall.

## SEC-02 Third-party geocoding without disclosure
- Severity: Medium
- Files: `src/features/location/CityPicker.tsx`
- Description: City search text and GPS coordinates are sent to `nominatim.openstreetmap.org` (OpenStreetMap Foundation). No privacy notice in the app. Nominatim's usage policy asks for an identifying User-Agent/Referer and at most 1 request per second; requests are made per search without debouncing review. Not verified against the current policy text in this audit.
- Fix: disclose in a privacy policy and in-app, debounce, consider an offline city list or a different provider.

## SEC-03 License and provenance of bundled content unknown
- Severity: High for any public distribution (not a runtime security issue)
- Files: `public/audio/adhan-tobar.mp3`, `public/data/tafsir/*`, `public/data/quran.json`, `public/data/adhkar.json`
- Description: The repo records no license, author or source URL for the Tobar adhan recording, the Quran text, Muntakhab and Wasit tafsir texts (extracted from an earlier single-file app) or the adhkar list. Muyassar was fetched from quran.com (per README) and its license is not recorded. Recitations stream from everyayah.com, whose terms were not reviewed.
- Fix: record source and license per asset in a `DATA_SOURCES.md`; replace anything with unclear rights before Play release.

## SEC-04 Local storage is plaintext
- Severity: Low
- Files: `src/app/store.ts` (key `noor-settings`)
- Description: City and coordinates, reading position, bookmarks, khatma log, worship counters are in WebView localStorage, unencrypted, per-app sandbox. They reveal religious practice and location. No credentials stored. `allowBackup=true` means they may be included in Android backups.
- Fix: set `allowBackup=false` or define backup rules; mention in privacy policy.

## SEC-05 Android backup enabled
- Severity: Low. Generated manifest has `android:allowBackup="true"`. See SEC-04.

## SEC-06 No Content-Security-Policy
- Severity: Low
- Files: `index.html`
- Description: No CSP meta tag. The app has no remote scripts and no user-generated HTML, so exposure is small. Adding CSP must allow `everyayah.com`, `nominatim.openstreetmap.org`, blob: audio and the service worker.

## SEC-07 Permissions
- Merged manifest (from generated project + `local-notifications` 8.3.1 manifest): `INTERNET`, `POST_NOTIFICATIONS`, `SCHEDULE_EXACT_ALARM`, `RECEIVE_BOOT_COMPLETED`, `WAKE_LOCK`. All have a use. `SCHEDULE_EXACT_ALARM` triggers a Play policy review (alarm/clock-style use must be justified; prayer-time reminders are a known use case but check the current policy). No location permission is declared (see TECH-06).

## SEC-08 Network communication
- All remote URLs are HTTPS. No cleartext traffic configured. No certificate pinning (not needed here).

## SEC-09 CI and repository access
- Workflows use the default `GITHUB_TOKEN`; the APK workflow now has `contents: write` to publish releases. No custom secrets. The repository is public. Temporary personal access tokens created during development were deleted after use (token list empty at last check).

## Privacy policy requirements (for Play)
Needed before store release: a hosted policy that states data stored on device, location use (if added), Nominatim and everyayah.com requests, notification permission, no data sold, and a contact. Fill the Data safety form accordingly.

## Third-party tracking
None found in source, build output or dependencies list (no analytics SDK).
