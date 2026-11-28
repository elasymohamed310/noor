# Phase 5: download queue resilience (TECH-08)

Branch: fix/phase-5-download-queue (from fix/phase-4-location). Not merged, main untouched.

## Problem
One failed ayah file made cacheAudio throw, the worker rethrew, Promise.all rejected and the outer catch cleared the whole queue.

## Change
- src/lib/retry.ts: withRetry (3 retries, delays 1.5s, 3s, 6s, stops when cancelled).
- queue.ts: each ayah is retried, then skipped if it still fails. A surah with any missing ayah is not marked downloaded and is listed as incomplete; the user sees a summary message and can press download again (cached ayahs are skipped). Cancel still works.
- Safety stop: 5 failed ayahs in one surah stops the whole queue with a "connection looks down" message, so an offline phone does not spend minutes retrying thousands of files.
- No dependency change, no audio source/content change.

## Tests
tsc and vite build clean. vitest 65 pass, including 4 for withRetry and 2 for the queue (continues after one failure; aborts when offline). Cache and fetch are mocked.
NOT tested: real downloads on a slow connection or the device.

## Risks / notes
- Thresholds (3 retries, 5 failures) are my choice, easy to tune.
- Messages shown per run, not per ayah; failed surahs are not persisted across app restarts (the cache check in refresh still shows true state).
- Download page UI shows the new message through the existing error line.
