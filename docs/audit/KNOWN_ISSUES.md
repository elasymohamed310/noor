# NOOR - Known Issues (index)

> **تاريخي (2026-11-28):** كُتب هذا التقرير في تدقيق المرحلة 0 على `main` قبل شغل المصحف والختمة. لا يوصف الفرع الحالي `feat/mushaf-layout-khatma` @ `078115f`؛ الحالة الحيّة في `docs/FEATURE_STATUS.md` والخطة في `docs/PRODUCT_ROADMAP.md`. لم يُحذف أي محتوى من التقرير الأصلي.

Every issue has its full write-up (description, files, reproduction, fix, regression risk) in the linked document.

| ID | Severity | Title | Document |
|---|---|---|---|
| TECH-01 | High | Daily counters reset at UTC midnight | TECHNICAL_AUDIT.md |
| TECH-02 | High | Notifications run out after 14 days without opening the app | TECHNICAL_AUDIT.md |
| TECH-03 | High (device) | Exact alarm permission may be denied | TECHNICAL_AUDIT.md |
| TECH-04 | High (device) | MIUI battery/autostart can kill alarms | TECHNICAL_AUDIT.md |
| TECH-06 | High (unverified) | No location permission in the Android manifest | TECHNICAL_AUDIT.md |
| CONTENT-01 | High | Adhkar have no sources or grading | ISLAMIC_CONTENT_AUDIT.md |
| CONTENT-03 / SEC-03 | High before release | Source and license of Quran, tafsir, adhkar and the Tobar adhan unknown | ISLAMIC_CONTENT_AUDIT.md, SECURITY_AUDIT.md |
| TECH-05 | Medium | Re-plan cancels notifications before scheduling, errors swallowed | TECHNICAL_AUDIT.md |
| TECH-07 | Medium | No background audio or media session | TECHNICAL_AUDIT.md |
| TECH-08 | Medium | One failed download aborts the queue | TECHNICAL_AUDIT.md |
| TECH-10 | Medium | `android/` not versioned | TECHNICAL_AUDIT.md |
| TECH-11 | Medium | CI does not run tests | TECHNICAL_AUDIT.md |
| TECH-13 | Medium | No release build, signing, privacy policy | TECHNICAL_AUDIT.md |
| TECH-14 | Medium | 7 dev-dependency vulnerabilities (2 critical, dev only) | TECHNICAL_AUDIT.md |
| TECH-17 | Medium (unverified) | Service worker and app share one audio cache name | TECHNICAL_AUDIT.md |
| CONTENT-02 | Medium | Tafsir coverage gaps, nearest-earlier fallback | ISLAMIC_CONTENT_AUDIT.md |
| CONTENT-04 | Medium | Page view is not the printed mushaf layout | ISLAMIC_CONTENT_AUDIT.md |
| SEC-01 | Medium | Public debug keystore in git | SECURITY_AUDIT.md |
| SEC-02 | Medium | Nominatim receives search text and coordinates, no disclosure | SECURITY_AUDIT.md |
| TECH-09, TECH-12, TECH-15, TECH-16, TECH-18 | Low | see document | TECHNICAL_AUDIT.md |
| SEC-04, SEC-05, SEC-06 | Low | plaintext storage, backup, no CSP | SECURITY_AUDIT.md |
| CONTENT-05, 06, 07 | Low (verify) | Hijri source, occasions, audio metadata | ISLAMIC_CONTENT_AUDIT.md |

Critical: none confirmed. Several High items are device-only and might turn out Critical (notifications not firing) when tested on the phone.
