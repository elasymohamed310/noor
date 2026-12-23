# NOOR - Project Overview (Phase 0 audit)

> **تاريخي (2026-11-28):** كُتب هذا التقرير في تدقيق المرحلة 0 على `main` قبل شغل المصحف والختمة. لا يوصف الفرع الحالي `feat/mushaf-layout-khatma` @ `078115f`؛ الحالة الحيّة في `docs/FEATURE_STATUS.md` والخطة في `docs/PRODUCT_ROADMAP.md`. لم يُحذف أي محتوى من التقرير الأصلي.

Audit date: 2026-11-28. Audited commit: `5bba081` (main). Branch: `audit/phase-0-technical-audit`. Backup tag: `backup/pre-audit-5bba081`.
No production code was changed. This branch only adds files under `docs/audit/`.

## Identity
- Name: NOOR (نور). appId `com.noor.app`, appName `نور` (capacitor.config.ts).
- Repo: https://github.com/elasymohamed310/noor. Web: https://elasymohamed310.github.io/noor/
- APK: https://github.com/elasymohamed310/noor/releases/download/debug-latest/noor-debug.apk (debug-signed, not a store build).

## Stack
- TypeScript 5.9, React 19, Vite 7, Tailwind 4, react-router-dom 7 (HashRouter), zustand 5 (persist to localStorage key `noor-settings`, version 4).
- Capacitor 8 (`@capacitor/core`, `@capacitor/android`, `@capacitor/local-notifications` 8.3.1).
- `adhan` 4.4.3 (prayer times), `@tanstack/react-virtual` (installed, see TECH-12), `html-to-image` (share cards), vite-plugin-pwa 1.3 (Workbox generateSW).
- Tests: vitest 3 + jsdom + testing-library.

## Architecture
- Single-page app, no backend, no database, no accounts. All data is static JSON under `public/data` (23 MB) plus one mp3 (`public/audio/adhan-tobar.mp3`, 1.8 MB).
- State: one zustand store (`src/app/store.ts`) persisted in localStorage. Audio files cached in the browser Cache API (`noor-audio-v1`).
- Quran search runs in a Web Worker (`src/workers/search.worker.ts`).
- Android: the `android/` folder is NOT in git. CI runs `npx cap add android` on every build, then `cap sync`, then `./gradlew assembleDebug` (`.github/workflows/android-debug.yml`).
- Web: `.github/workflows/pages.yml` builds `dist` and deploys to GitHub Pages on every push to main.

## Entry points
`index.html` -> `src/main.tsx` (HashRouter) -> `src/App.tsx` routes: `/`, `/quran`, `/quran/:surah`, `/mushaf/:page`, `/khatma`, `/downloads`, `/bookmarks`, `/adhkar`, `/qibla`, `/settings`, `/times`, `/tasbih`, `/calendar`.

## Build and scripts
`npm run dev | build (tsc -b && vite build) | preview | data | test`. Helper scripts in `scripts/`: build-data, fetch-muyassar, verify, shoot, audio-test, pwa-test, share-test. `verify.mjs` needs `tools-source/noor.html`, which is not in the repo (see TEST_RESULTS).

## External services at runtime
- `everyayah.com` - per-ayah recitation mp3 (3 reciters).
- `nominatim.openstreetmap.org` - city search and reverse geocode (CityPicker).
- Nothing else. No analytics, ads, crash reporting or tracking SDK found.

## Size
About 3,700 lines of TypeScript/TSX across 5 test files and about 45 source files. Production JS bundle 396 kB (125 kB gzip).

## Git history
`44b7f80` initial PWA + Capacitor + CI, `7416349` Pages deploy, then v2 work `89170c2` (mushaf pages, khatma), `f8955ce` (notifications), `5bba081` (download manager, keystore, release workflow). Note: v2 commits were pushed straight to main before the Phase 0 rules were set.
