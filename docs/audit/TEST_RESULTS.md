# NOOR - Test Results

> **تاريخي (2026-11-28):** كُتب هذا التقرير في تدقيق المرحلة 0 على `main` قبل شغل المصحف والختمة. لا يوصف الفرع الحالي `feat/mushaf-layout-khatma` @ `078115f`؛ الحالة الحيّة في `docs/FEATURE_STATUS.md` والخطة في `docs/PRODUCT_ROADMAP.md`. لم يُحذف أي محتوى من التقرير الأصلي.

Run on 2026-11-28 in a Linux sandbox (Node 22.23, Chrome headless). No Android device or emulator was available.

## Executed and passed
| Check | Command | Result |
|---|---|---|
| Type check | `npx tsc -b` | No errors |
| Production build | `npm run build` | Success, no warnings. JS 396 kB (125 kB gzip), CSS 28.9 kB, service worker generated |
| Unit tests | `npx vitest run` | 5 files, 17 tests, 17 passed |
| - arabic.test.ts | 4 | pass (normalization, query words) |
| - playback.test.ts | 5 | pass (repeat/advance logic) |
| - pages.test.ts | 3 | pass (page mapping covers 6,236 ayahs once across 604 pages, juz 1 and 30) |
| - notifications.test.ts | 3 | pass (schedule builder: disabled, uniqueness, per-prayer toggles) |
| - streak.test.ts | 2 | pass (khatma streak, day diff) |
| Dependency audit | `npm audit` | 7 findings, all dev/build tools (see TECH-14) |
| Data integrity | custom scripts (see ISLAMIC_CONTENT_AUDIT) | counts, order, text vs reference, tafsir keys |
| Secret scan | grep across repo | none found |
| Android project generation | `npx cap add android` + `cap sync` in a scratch copy | Success; manifest inspected |
| CI | GitHub Actions on commit `5bba081` | Android debug APK: success. Pages: first run failed on an artifact lookup error, re-run succeeded |
| Smoke screenshots | headless Chrome of `/#/mushaf/2`, `/#/khatma`, `/#/settings`, `/#/downloads` | Pages render (taken earlier in v2 work, not repeated in the audit) |

## Failed
None.

## Could not be executed
| Check | Why |
|---|---|
| `scripts/verify.mjs` | Needs `tools-source/noor.html`, not in the repo |
| `scripts/audio-test.mjs`, `pwa-test.mjs`, `share-test.mjs` | Need a running browser harness and network; not run in this audit (not part of `npm test`) |
| Gradle build locally | CI builds it; no Android SDK here |
| Lighthouse / performance profile | Not run |
| Fetching reciter audio | Not attempted |

## Not covered by any automated test
Stores (zustand), downloads queue, tafsir loading, UI components, routes, location picker, qibla compass, share image, service-worker offline behaviour.

## Requires a physical Android device
Prayer and adhkar notifications while app closed and after reboot; adhan sound and its 4:24 length as notification sound; exact-alarm permission on Android 12-15; MIUI autostart and battery behaviour; location permission and "use my location"; background audio and lock screen; offline playback from cache in the APK; compass sensor; share sheet; install-over-old-APK upgrade; real performance on Redmi Note 11S; prayer times against the user's usual app.
