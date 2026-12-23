# Phase 3: notifications (TECH-05, TECH-03, TECH-02, TECH-04)

Branch `fix/phase-3-notifications`, based on `fix/phase-1-ci-local-time` (fc345ef), so the CI test gate applies. Not merged, not deployed. Nothing was tested on a phone.

## What changed (files)
| File | Change |
|---|---|
| `src/lib/notifications.ts` | Safe re-planning, exact-alarm handling, 30-day horizon, sync status, test notification |
| `src/features/settings/NotificationsSection.tsx` | Status, exact-alarm state, test button, Redmi steps |
| `src/App.tsx` | Also re-plan when the app returns to the foreground |
| `src/lib/notifications.test.ts` | Expectations now derived from `DAYS_AHEAD` instead of a hard-coded 14 |
| `src/lib/notifications.sync.test.ts` (new) | 15 tests with a fake plugin |
| `docs/PHASE_3_NOTIFICATIONS_REPORT.md` (new) | this report |

## TECH-05 safe rescheduling
- Before: `getPending`, `cancel(all)`, then `schedule`; errors swallowed in `App.tsx` (`.catch(() => undefined)`).
- Now: build the plan, schedule only items that are new or changed, then cancel only stale ids. On any error nothing is cancelled and the previous schedule stays; the error is stored (`lastSyncError`) and shown in settings.
- Plugin evidence (`@capacitor/local-notifications` 8.3.1, `LocalNotificationManager.kt` `schedule()`): for an id it calls `dismissVisibleNotification(id)` and `cancelTimerForNotification(id)` then rebuilds, so scheduling an existing id replaces it. This is also why unchanged items are skipped: re-scheduling would dismiss a notification already showing in the tray.
- A signature per id (time, channel, title, body, exact flag) is kept in a small separate localStorage record `noor-notif-status`. The zustand store and its persist version (4) are untouched.
- Calls never overlap; calls made while one runs collapse into one follow-up run with the newest settings.
- Notification permission missing: the background re-plan keeps what exists, records the error, and never prompts.

## TECH-03 exact alarms
- Plugin evidence (`LocalNotificationsPlugin.kt`): with `isExactNotification` true (the default) and no exact-alarm permission on Android 12+, `schedule()` itself opens the system "Alarms & reminders" screen. Our sync runs at every start, so that screen could appear again and again.
- Now: prayer notifications ask for an exact alarm only when `checkExactNotificationSetting()` already says granted. Otherwise they are scheduled inexact with no prompt. Adhkar reminders are always inexact. If the phone cannot tell (the check throws), the state is `unknown` and everything is inexact.
- The settings screen opens only from a button the user taps. The app re-checks the state when it returns to the foreground and re-plans.
- Plugin docs say granting the permission restarts the app and removes exact alarms scheduled before. The re-plan on the next start recreates them. What the user sees: needs a device test.

## TECH-02 horizon and refresh
- `DAYS_AHEAD` 14 to 30 (about 210 alarms). Android's per-app alarm limit is higher than this, but it is not verified on the Redmi.
- Re-plan on start (as before), on every return to the foreground, and when settings change. Settings shows how many days the schedule covers and warns under 5 days.
- NOT done: a refresh while the app is closed for weeks. It needs a native periodic job (WorkManager or a background plugin), which means a new dependency or native code. Not done without approval. Until then the app must be opened about every 30 days; settings tells the user to open it every two weeks.

## TECH-04 MIUI
- Added a "test notification in 15 seconds" button: same channel, sound and exactness as real prayer notifications (id 900001, never cancelled by a re-plan).
- Added numbered steps for Redmi (Autostart, battery "No restrictions", notification importance, lock in recents), worded as steps that can differ by MIUI/HyperOS version, and stated that they are not a guarantee.
- NOT done: a "missed notification" detector. The plugin cannot tell reliably whether a notification fired, so it would give false alarms. Decided against it.
- Whether any of this makes the adhan fire on the Redmi: unknown until `DEVICE_TEST_CHECKLIST` items D-03 to D-11 are run.

## Tests
- Before this phase: 40 tests. After: 55 (15 new), all pass. `npx tsc -b` and `npm run build` pass. No dependency changed.
- New tests: 30-day plan (unique ids, all future, exact flag per kind), 7 slots per day across Cairo DST dates, `diffPlan`, schedule-before-cancel order, failure keeps old schedule, unchanged plan schedules nothing, exact granted / denied / unknown, settings screen never opened, permission missing, switching off keeps only the test id, overlap collapse, coverage days, test notification.
- Existing test change: `notifications.test.ts` hard-coded 13 (= 14 days - 1); now `DAYS_AHEAD - 1`. Same assertion meaning.

## Risks and limits
- Not verified on a device: exact-alarm behaviour per Android version, MIUI behaviour, the 210-alarm schedule, what the user sees after granting exact alarms.
- The signature record lives in localStorage; if the user clears app data, the next start re-schedules everything (safe, replaces by id).
- Channel sound cannot be changed after the channel is created (TECH-16, not touched).
- Existing fragility: a notifications test depends on the machine time zone (reported in Phase 1).

## Device tests needed from the user (Redmi Note 11S)
1. Turn on notifications; note whether the "Alarms & reminders" screen opens by itself (it should not).
2. Press the test button, lock the screen, and check the sound and the notification after 15 s. Repeat with Autostart on/off and battery saver on/off.
3. Allow exact alarms from the button, return to the app, and check the settings status.
4. Wait for the next real prayer with the app closed and note the delay in minutes.
5. Restart the phone and check the next prayer without opening the app.

## Rollback
Delete the branch (not merged). After a merge: `git revert` the phase commit. Stored settings are unchanged, so no data migration is needed; the extra localStorage key `noor-notif-status` can be ignored.


## The adhan sound has to be in res/raw (added 2026-12-07)

Capacitor resolves the channel's `sound: 'adhan_tobar.mp3'` against `android/app/src/main/res/raw`,
not against the web assets. A build that only copies the mp3 into `assets/public` produces a
notification with the system's default tone, and nothing in the UI shows the difference.
`scripts/android-raw.mjs` copies `public/audio/adhan-tobar.mp3` to
`android/app/src/main/res/raw/adhan_tobar.mp3`; run it after `npx cap sync android` and before
gradle, and check the APK with `unzip -l app-release.apk | grep res/raw`.
