# Khatma (ختمة) and daily wird

A plan to finish the Quran in a chosen number of days, with a daily portion, progress and
one-tap "mark today's portion".

## Model

`src/lib/khatma.ts` — pure functions, no React:

- `KhatmaPlan`: `{ startedAt: 'YYYY-MM-DD', days: number }` plus the read-page set and a
  per-day log, kept in the store (`khatma`).
- `portionFor(plan, read, log, today)` returns the day's portion as a list of page numbers:
  remaining pages ÷ days left, rounded up, capped at the remaining count. If the reader is
  behind the straight-line schedule, the portion grows to catch up; the screen says by how
  many pages ("متأخر ١٢ صفحة — الورد اتظبط تلقائي على الأيام الفاضلة").
- `streak` counts consecutive days with any reading logged, ending today or yesterday.
- `finishBy` gives the projected finish date, `daysBetween` the remaining days.
- Flags on the portion: `behind`, `doneTodayEnough`, `complete`.

Marking a portion calls `markPagesRead(pages)` in the store: it adds the pages to the read
set and bumps today's count in the log, so progress, the streak and the 7-day chart all move
together.

## Screen

`src/features/khatma/KhatmaPage.tsx`

- **No plan yet**: presets for 7 / 15 / 30 / 60 / 90 days, each showing pages per day, plus a
  custom duration (± 5 days, 1–604) with a live pages-per-day preview.
- **Active**: progress bar with percent and "N من ٦٠٤ صفحة · فاضل M", today's portion as a
  page range with a done counter, "علّم ورد النهارده" / "خلصت ورد النهارده ✓", "افتح الورد"
  straight into the mushaf at the first page of the portion, the behind-schedule note,
  streak / days-left / khatmas-finished stats, a bar chart of the last 7 days, duration chips
  to re-plan mid-khatma, and a continue link.
- **Finished**: completion state with the option to start a new khatma.

## Tests

`src/lib/khatma.test.ts` covers portion sizing, catch-up when behind, the last-day and
finished cases, streak edges (today empty, yesterday, gap), and the finish date.

## Deliberately not done

- No notifications or reminders for the daily wird. The app has a notifications phase
  already; wiring the wird into it is a separate change.
- No per-juz or per-surah planning; the plan is page-based because the mushaf view is
  page-based.
