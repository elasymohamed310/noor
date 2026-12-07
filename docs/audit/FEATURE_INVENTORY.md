# NOOR - Feature Inventory

> **تاريخي (2026-11-28):** كُتب هذا التقرير في تدقيق المرحلة 0 على `main` قبل شغل المصحف والختمة. لا يوصف الفرع الحالي `feat/mushaf-layout-khatma` @ `078115f`؛ الحالة الحيّة في `docs/FEATURE_STATUS.md` والخطة في `docs/PRODUCT_ROADMAP.md`. لم يُحذف أي محتوى من التقرير الأصلي.

Status legend: **Verified-web** = exercised by unit test or headless browser in this audit. **Built** = compiled and CI-built, not exercised. **Device-only** = can only be proven on a physical Android phone. Nothing below was run on a real device.

| Feature | Source files | Implementation | Data source | Status | Known limits |
|---|---|---|---|---|---|
| Quran reader (114 surahs) | `features/quran/QuranPage.tsx`, `SurahPage.tsx`, `useQuran.ts` | One flowing paragraph per 25-ayah chunk, long-press ayah menu, font size, bismillah header | `public/data/quran.json` (114 surahs, 6,236 ayahs) | Verified-web (text/ordering checked, UI smoke screenshot of home/others) | Uthmani text, not glyph-accurate Madina layout |
| Mushaf by page (604) | `features/quran/MushafPage.tsx`, `lib/pages.ts` | Groups ayahs per page, swipe/next/prev/jump, juz label | `public/data/pages.json` from alquran.cloud (page+juz per ayah) | Verified-web (unit tests: 6,236 ayahs map to 604 pages exactly once) | Layout is not the printed mushaf line layout. Page mapping not compared with a printed mushaf. No audio/tafsir/bookmark actions on this view (tap opens surah view) |
| Search | `features/quran/useAyahSearch.ts`, `workers/search.worker.ts`, `lib/arabic.ts` | Normalized Arabic substring/word scoring in worker | quran.json | Verified-web (arabic.test.ts, 4 tests) | Relevance scoring not tested beyond normalization |
| Tafsir | `features/tafsir/*` | Bottom sheet, 3 editions; falls back to nearest earlier entry and marks it as non-exact | `public/data/tafsir/{muntakhab,muyassar,wasit}` | Built | Coverage gaps (see ISLAMIC_CONTENT_AUDIT). Provenance of muntakhab/wasit not recorded in repo |
| Audio playback | `features/audio/*`, `lib/reciters.ts`, `lib/playback.ts`, `lib/audioCache.ts` | HTMLAudioElement, ayah-by-ayah, repeat, cached blob first | everyayah.com | playback.test.ts only (5 tests, logic) | No MediaSession/foreground service, so background/lock-screen playback unverified. Needs internet unless downloaded |
| Audio downloads | `features/downloads/*`, `useSurahDownload.ts` | Cache API, 3 parallel fetches, queue store, storage estimate | everyayah.com | Built, screenshot of page only | One failed ayah aborts the whole queue (TECH-08) |
| Daily adhkar | `features/adhkar/AdhkarPage.tsx` | 8 sections, 97 items, counters, favorites, custom adhkar | `public/data/adhkar.json` | Built | **No source/reference field on any item** (CONTENT-01). Daily reset uses UTC (TECH-01) |
| Prayer times | `lib/prayer.ts`, `features/home`, `features/times` | `adhan` lib, 12 methods, madhab, per-prayer minute adjustments, month table | computed on device | Verified-web (screenshot shows times; notifications.test.ts exercises daySlots) | Not compared against an authority (Egyptian Survey Authority tables) in this audit |
| Prayer/adhkar notifications | `lib/notifications.ts`, `features/settings/NotificationsSection.tsx` | Local notifications, 14 days ahead, re-plan on app open/setting change; adhan sound via channel | local | Device-only. Unit tests cover only the schedule builder (3 tests) | See TECH-02..05 |
| Adhan audio (Tobar) | `public/audio/adhan-tobar.mp3` (4:24, mono 32 kHz) | Notification channel sound; copied to `res/raw` in CI | file came from the original single-file app | Built | Source and license unknown (SEC-03). A 4-minute file as a notification sound is untested |
| Qibla | `features/qibla/QiblaPage.tsx`, `lib/qibla.ts` | Great-circle bearing + DeviceOrientation compass | computed | Built | Compass accuracy and Android sensor behavior are device-only |
| Tasbih | `features/tasbih/TasbihPage.tsx` | Counter, targets 33/99/100/1000, vibrate on target, daily reset | local | Built | Daily reset is UTC (TECH-01) |
| Hijri calendar | `lib/hijri.ts`, `features/calendar`, `lib/occasions.ts` | `Intl` islamic-umalqura with +/- day offset, occasions, fasting days | device ICU | Built, shown on home screenshot (18 Jumada II 1448 on 2026-11-28) | Umm al-Qura, not Egyptian Dar al-Ifta; depends on device ICU version |
| Khatma tracker | `features/khatma/KhatmaPage.tsx`, store | Plan 7/15/30/60 days, pages marked read manually, streak, completed count | local | Verified-web (streak/day helpers, 2 tests) | Day boundaries UTC (TECH-01). Not tied to reading position automatically |
| "Daily Quran portion" | none | Not implemented separately (khatma gives a pages/day target) | - | Not present | - |
| Bookmarks / last read | `features/quran/BookmarksPage.tsx`, store | Ayah bookmarks, last position | local | Built | - |
| Favorites (adhkar) | store | list of ids | local | Built | - |
| Settings | `features/settings/*` | Theme, city, method, madhab, adjustments, reciter, repeat, notifications | local | Built | - |
| City selection | `features/location/CityPicker.tsx` | 27 built-in cities, Nominatim search, browser geolocation | cities.json, OSM | Built | Geolocation inside the APK needs location permission not declared (TECH-06) |
| Share as image | `features/share/ShareImage.tsx` | html-to-image PNG | local | Built | Android WebView share path unverified |
| PWA / offline web | `vite.config.ts` | Workbox precache + runtime caches | - | Built | Offline behaviour not re-tested in this audit |
