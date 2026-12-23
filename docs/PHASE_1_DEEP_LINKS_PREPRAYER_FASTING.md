# Phase 1: notification deep links, pre-prayer reminder, fasting reminders

Branch `feat/notification-deep-links-preprayer-fasting`, based on `feat/dhikr-reminders-prayer-widget`
(e2cda19), **not** on `main`. The spec's precondition was that the dhikr-reminders/widget branch be
merged and tested on a real phone for a day. It has not been: the widget has never been built or
tested on a device. Phase 1 needs `DHIKR_REMINDERS`, the dhikr slots 7-15/16-20 and the notification
layout that only exist on that branch, so it is built on top of it. Nothing merged, nothing deployed,
`main` untouched.

Nothing here was tested on a phone. Everything below marked "verified" is verified by `tsc`, unit
tests and a headless render only.

## What changed

| File | Change |
|---|---|
| `src/lib/notifDest.ts` (new) | `NotifDest` type, `parseNotifDest`, `destPath`, `sectionFromHash` |
| `src/lib/prePrayer.ts` (new) | the pre-prayer setting: default off, 1-60 minutes, safe normalise, labels |
| `src/lib/fasting.ts` (new) | the fasting setting, hijri day test, which reminder a day gets, its time |
| `src/lib/notifications.ts` | `extra` destination on every planned notification, slots 21-25 and 26-28, pre-prayer and fasting in `buildSchedule`, `hijriOffset` argument, destination in the plan signature |
| `src/lib/migrate.ts` | `notif.prePrayer` and `notif.fasting` normalised field by field; store version 7 -> 8 |
| `src/lib/resync.ts` | passes the user's `hijriOffset` |
| `src/App.tsx` | `useNotificationDeepLink`: tap opens the destination; re-plan also depends on `hijriOffset` |
| `src/features/adhkar/AdhkarPage.tsx` | opens, scrolls to and briefly marks the section a notification names |
| `src/features/settings/PrePrayerFastingSection.tsx` (new) | the two settings blocks |
| `src/features/settings/NotificationsSection.tsx` | renders that section under the prayer switches |
| tests (new) | `prePrayer.test.ts`, `fasting.test.ts`, `notifDest.test.ts`, `notifications.phase1.test.ts`, `adhkarDeepLink.test.tsx`, `prePrayerFasting.test.tsx`; three added to `notifications.sync.test.ts` |

## Notification ids

`ID_STRIDE` stays 40. New slots, never reused:

| Slots | What |
|---|---|
| 1-5 | the five prayers (unchanged) |
| 6 | khatma wird (unchanged) |
| 7-15 | one per dhikr section (unchanged) |
| 16-20 | after-prayer reminder (unchanged) |
| **21-25** | **pre-prayer reminder, in the prayer order fajr/dhuhr/asr/maghrib/isha** |
| **26-28** | **fasting: white day, Monday, Thursday** |
| 29-40 | free |

## Deep links

- Every planned notification carries `extra = {dest: ...}`: prayers and the pre-prayer reminder ->
  home, a dhikr reminder -> `{dest:'adhkar', sectionIndex}` from `DHIKR_REMINDERS`, the khatma wird ->
  `/khatma`, fasting -> `/calendar`, the test notification -> home.
- `localNotificationActionPerformed` is wired in `App.tsx` through a dynamic import, so the web build
  never loads the plugin. The plugin keeps the event until a listener exists (`notifyListeners(..., true)`
  in `LocalNotificationsPlugin.kt`, reached from `BridgeActivity.load()` -> `onNewIntent(getIntent())`),
  which is what makes a tap on a **closed** app work: the launch intent is the notification's intent.
- A missing or unreadable `extra` (an old notification, a hand-made one) opens the home screen.
- The adhkar screen reads `?section=` from the hash itself instead of the router, so a tap opens the
  right section and the section gets `scroll-mt-[84px]` + a 2.6 s ring. The scroll runs in a second
  effect after the section is actually open; scrolling in the same effect landed on the layout that was
  about to collapse (found in a headless render, fixed).

## Pre-prayer reminder

- One switch and one offset for all five prayers, off by default. 5/10/15 or a custom 1-60.
- Built inside the prayer loop, so a prayer switched off in the list gets no reminder.
- Always `CHANNEL_PRAYER` (the short sound) even when the adhan sound is on, and `exact` like the prayer.
- Planned over `PRE_PRAYER_DAYS_AHEAD` = 14 days, the same window as the dhikr reminders: 30 days of
  five extra alarms would take a phone with every reminder on past Android's ~500 pending alarms per app.
  The settings screen already asks for the app to be opened every two weeks.

## Fasting reminders

- Two independent switches, both off by default: the white days (13, 14, 15 of the **hijri** month via
  `hijriNumbers` and the user's own day offset) and Monday/Thursday.
- Time: 30 minutes after Fajr by default, or a fixed clock time.
- A Monday that is also a white day gets **one** reminder (the white-day one when that switch is on,
  otherwise the weekday one).
- Destination `/calendar`; `CHANNEL_ADHKAR` (its description is now "تذكير بالأذكار والصيام").
- Planned inside the existing 30-day window and re-planned on every app open, like everything else.
- No religious text was added or changed: the bodies say what day it is and that it is a voluntary fast.

## Acceptance criteria

| Criterion | State |
|---|---|
| `npx tsc -b` clean | verified |
| `npx vitest run` all green (old + new) | verified: 46 files, 289 tests |
| `npm run build` succeeds | verified |
| No duplicate notification after a settings change | verified in tests: schedule-before-cancel by id, unchanged items skipped by signature, a changed hijri offset replaces the fasting ids instead of adding a set |
| No notification for a time already past today | verified: `buildSchedule` filters `at > now`; a test at 3 pm asserts today's fajr and dhuhr reminders are absent |
| No break to existing ids | verified: a payload from the previous version plans no slot 21-28 and keeps 1-20 as before |
| Tested on a real Android phone, airplane mode | **not done, not possible here** |

## Device checklist (Redmi / MIUI)

1. Settings -> الإشعارات: turn on تذكير قبل الصلاة, pick 10 minutes, and check the row says «قبل كل صلاة ١٠ د».
2. Tap «جرّب إشعار الآن» and wait: does it arrive, and does tapping it open the home screen?
3. Turn on تذكير الأذكار and one section (e.g. النوم). When it fires, tapping it must open الأذكار on
   النوم, scrolled to it and ringed. This is the one that also has to work with the app closed: force-stop
   نور from the recents screen, then tap the notification when it arrives.
4. Turn on الأيام البيض and الاثنين والخميس. In a month, on 13/14/15 hijri (and on a Monday/Thursday)
   the notification must open التقويم. If the hijri day looks wrong, change تعديل يوم الهجري in settings
   and confirm the reminder moves with it.
5. MIUI specifics: Autostart on, battery "No restrictions", notification importance high for both
   channels, and the app locked in recents. MIUI also throttles exact alarms: if the pre-prayer reminder
   arrives minutes late, check «المنبّهات والتذكيرات» and re-run the test.
6. Report what arrived, what was late, and anything that only happened after a reboot.
