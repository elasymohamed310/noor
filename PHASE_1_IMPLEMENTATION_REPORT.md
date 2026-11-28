# Noor Phase 1: CI test gate and local-time daily counters

## Summary
- Starting commit: `5bba081` (main, unchanged). Branch: `fix/phase-1-ci-local-time`. Main was not touched, nothing merged, nothing published or deployed.
- Backup verified before changes: tag `backup/pre-audit-5bba081` exists on GitHub and points to `5bba08122eefcfc0c4d093851826aa71c38fdde3`, equal to the audited commit. `git ls-remote` matched. `5bba081` is a valid commit.
- Pre-checks: remote `https://github.com/elasymohamed310/noor`; working tree clean (0 changes); scripts `build` (`tsc -b && vite build`) and `test` (`vitest run`); 17 tests in 5 files before; workflows only ran `npm ci` and `npm run build`; no vitest config file (default node environment); zustand persist `name: 'noor-settings', version: 4`, no `migrate`. The repository state matched the audit.

## Files changed (9, +341/-8, no dependency or religious-content files)
| File | Reason |
|---|---|
| `.github/workflows/test.yml` (new) | Reusable gate: `npm ci`, `npx tsc -b`, `npx vitest run`, `npm run build`. Read-only permissions, no secrets. |
| `.github/workflows/ci.yml` (new) | Runs the gate on pushes to non-main branches and pull requests into main. One run per branch (concurrency group). Main is not run here, to avoid a third run. |
| `.github/workflows/pages.yml` | Added `test` job (calls test.yml); `deploy` has `needs: test`. Nothing else changed. |
| `.github/workflows/android-debug.yml` | Same: `test` job, `build` has `needs: test`. Keystore, adhan copy, artifact upload and the main-only release publish are unchanged. |
| `src/lib/dayKey.ts` (new) | `dateKey(date?)` from local year/month/day (`YYYY-MM-DD`); `daysBetweenKeys`, `addDaysToKey` do calendar arithmetic on the Y/M/D numbers only. |
| `src/app/store.ts` | `todayKey(date?)` now returns `dateKey(date)` (was `toISOString().slice(0,10)`). Same export name, so all callers (adhkarDay, tasbih.day, khatma startedAt and log) are fixed with no other edit. |
| `src/features/khatma/KhatmaPage.tsx` | `daysBetween` and `streak` use the key helpers; no `toISOString`, no `T00:00:00Z` parsing. Same exports and behaviour. |
| `src/lib/dayKey.test.ts` (new, 14 tests) | Cairo 23:30 / 00:30 / 01:30, exact midnight, month, year, leap year, DST walks (Cairo spring and autumn, New York), key arithmetic. |
| `src/app/store.day.test.ts` (new, 9 tests) | Adhkar reset, tasbih reset, khatma log and streak, a realistic version-4 snapshot, mixed old/new keys. |

## Local-time implementation
Cause confirmed in code: `todayKey` took the UTC date, so for Cairo (UTC+2 winter, UTC+3 summer) the day changed at 02:00/03:00 local. A key is now the local calendar date. The streak code already did date-only arithmetic, but through UTC midnight parsing and `toISOString`; it now uses the shared helpers, so there is no mixing of instants and calendar dates.

## Persistence and migration decision: no migration, version stays 4
- Stored shape is unchanged (strings `YYYY-MM-DD`, same fields), so a version bump or `migrate` would not change anything and would only add risk.
- Old keys cannot be corrected: records have no timestamp, so a log entry made at 00:30 Cairo and keyed with the previous UTC date cannot be told apart from a real entry for that day. Rewriting them would be a guess, so history is left exactly as stored.
- Consequences (tested): khatma history, `read`, `completed`, `startedAt`, tasbih total and adhkar counts are preserved byte for byte. Old UTC-based keys stay in the log and count in streaks as the days they were saved under.
- One-time effect: if the app is first opened after the upgrade between local 00:00 and 02:00/03:00 (when the local date is ahead of the UTC date), the stored `adhkarDay` or `tasbih.day` differs from the new key once, so that day's adhkar progress and tasbih day-count reset once. Tasbih total and everything else are kept. A khatma entry made in that same window before the upgrade could count under the old date. This is covered by a test.

## Tests and results
| Step | Before (5bba081) | After |
|---|---|---|
| `npm ci` | ok (7 audit findings, unchanged, no dependency change) | ok |
| `npx tsc -b` | pass | pass, no errors |
| `npx vitest run` | 17 tests, 5 files, all pass | 40 tests, 7 files, all pass (17 old + 23 new) |
| `npm run build` | pass | pass (PWA precache 16 entries) |

Extra checks:
- The new tests fail against the old UTC implementation (12 failed when I temporarily put `toISOString` back; restored before commit).
- Time zone independence: each test sets `process.env.TZ` itself. Also run with the machine zone set to `Pacific/Kiritimati`: the new tests pass.
- Finding (not fixed, out of scope): the existing `src/lib/notifications.test.ts` fails when the machine zone is `Pacific/Kiritimati` (it builds dates in the machine's zone). It passes in GitHub Actions (UTC) and in normal zones.
- Diff review: only the 9 files above; `tsconfig.app.tsbuildinfo` (tracked, rewritten by the build) was restored, not committed. No data, audio, dependency, `package*.json`, app id or `public/` changes.

## CI verification on GitHub
| Run | Result |
|---|---|
| CI on `fix/phase-1-ci-local-time` | success: npm ci, type check, unit tests, build all passed |
| Temporary branch `tmp/ci-gate-pass` (android-debug trigger widened to this branch, publish step is main-only) | test success, then Android build success, publish skipped, so a passing test lets the existing workflow continue and still produces the APK artifact |
| Temporary branch `tmp/ci-gate-fail` (one deliberately failing test) | Type check ok, Unit tests failure, Production build skipped, downstream `build` job skipped (no APK) |
The two temporary branches existed only to prove the gate and were deleted afterwards; the failing test was never on the implementation branch. The Pages workflow uses the same `needs: test` pattern but its deploy was not run on a non-main branch (that would deploy production); this is verified by YAML parsing and by identical structure, not by a live run.

## Known limitations and risks
- The first runs of the new pages and APK workflows on main will happen on the first merge; the gate there is unproven live for Pages only (see above).
- A push to main now runs the test job twice (once per publishing workflow), about 1 minute each; accepted to keep each publish workflow self-gating.
- Branches without an open PR still run CI on every push; PRs from the same branch share the concurrency group.
- `npm audit` findings (TECH-14) are unchanged and out of scope.
- Day keys are local to the phone's time zone at the moment of the action; travel across time zones can shift the day (expected for a local-day counter).
- Not tested on a real device. Behaviour is verified by unit tests with a faked clock only.
- `finishKhatma`/`startKhatma` use the new local date for `startedAt`; an older khatma with a UTC `startedAt` can show a day difference of at most 1 in "days left" in the first days after upgrade.

## Rollback
- Not merged: delete the branch (`git push origin --delete fix/phase-1-ci-local-time`); main is untouched.
- After a merge: `git revert <merge or commit hash>`; stored data stays valid because the shape never changed. Full restore: tag `backup/pre-audit-5bba081`.

## Not started (per the stop condition)
Notification fixes, exact alarms, MIUI, location, downloads, dependency upgrades, tafsir/adhkar changes, UI changes. Waiting for explicit approval for Phase 2.
