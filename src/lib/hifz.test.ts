import { describe, expect, it } from 'vitest';
import {
  EMPTY_HIFZ,
  ayahKey,
  dueReviews,
  hifzSummary,
  isWordHidden,
  markMemorised,
  markReviewed,
  nextDue,
  normaliseHifz,
  planLabel,
  todayNew,
  toggleHiddenAyah,
  toggleHiddenWord,
  type HifzState,
} from './hifz';

const today = '2026-12-23';

const withPlan = (): HifzState => ({
  ...EMPTY_HIFZ,
  plan: { surah: 2, from: 1, to: 10, perDay: 3, startedAt: '2026-12-23' },
});

describe('hifz plan and schedule', () => {
  it('brings an ayah back the next day, then at widening intervals', () => {
    expect(nextDue(today, 0)).toBe('2026-12-24');
    expect(nextDue(today, 1)).toBe('2026-12-26');
    expect(nextDue(today, 2)).toBe('2026-12-30');
    expect(nextDue(today, 3)).toBe('2027-01-06');
    expect(nextDue(today, 4)).toBe('2027-01-22');
    // past the last interval it keeps the longest one instead of stopping
    expect(nextDue(today, 9)).toBe('2027-01-22');
  });

  it('records a memorised ayah and moves it out of today\'s new portion', () => {
    let state = withPlan();
    expect(todayNew(state, today).map((i) => i.ayah)).toEqual([1, 2, 3]);
    state = markMemorised(state, 2, 1, today);
    state = markMemorised(state, 2, 2, today);
    state = markMemorised(state, 2, 3, today);
    expect(todayNew(state, today)).toEqual([]);
    expect(state.progress[ayahKey(2, 1)]).toEqual({ memorisedAt: today, reps: 0, due: '2026-12-24' });
  });

  it('does not pile up a backlog when a day is missed', () => {
    let state = withPlan();
    for (const ayah of [1, 2, 3]) state = markMemorised(state, 2, ayah, today);
    // two days later the plan asks for at most one day's worth, not three days of arrears
    expect(todayNew(state, '2026-12-25').length).toBeLessThanOrEqual(3);
    expect(todayNew(state, '2026-12-25').map((i) => i.ayah)).toEqual([4, 5, 6]);
  });

  it('lists what is due for review, oldest first, and counts lateness', () => {
    let state = withPlan();
    state = markMemorised(state, 2, 1, '2026-12-20');
    state = markMemorised(state, 2, 2, '2026-12-22');
    const due = dueReviews(state, today);
    expect(due.map((d) => d.ayah)).toEqual([1, 2]);
    expect(due[0].late).toBe(2);
    expect(due[1].late).toBe(0);
  });

  it('pushes the next review out when one is done, and stops listing it', () => {
    let state = markMemorised(withPlan(), 2, 1, '2026-12-20');
    expect(dueReviews(state, today)).toHaveLength(1);
    state = markReviewed(state, 2, 1, today);
    expect(dueReviews(state, today)).toHaveLength(0);
    expect(state.progress[ayahKey(2, 1)]).toMatchObject({ reps: 1, due: '2026-12-26', lastReviewed: today });
  });

  it('counts progress, dues and the streak', () => {
    let state = withPlan();
    state = markMemorised(state, 2, 1, '2026-12-22');
    state = markMemorised(state, 2, 2, '2026-12-23');
    const s = hifzSummary(state, today);
    expect(s.memorised).toBe(2);
    expect(s.total).toBe(10);
    expect(s.percent).toBe(20);
    expect(s.due).toBe(1);
    expect(s.streak).toBe(2);
  });

  it('labels a plan range for the UI', () => {
    expect(planLabel({ surah: 2, from: 1, to: 10, perDay: 3, startedAt: today })).toBe('الآيات 1–10');
    expect(planLabel({ surah: 2, from: 5, to: 5, perDay: 1, startedAt: today })).toBe('الآية 5');
  });
});

describe('hiding text for self-testing', () => {
  it('hides one word, and shows it again on the second tap', () => {
    let state = toggleHiddenWord(EMPTY_HIFZ, 2, 255, 3);
    expect(isWordHidden(state, 2, 255, 3)).toBe(true);
    expect(isWordHidden(state, 2, 255, 4)).toBe(false);
    state = toggleHiddenWord(state, 2, 255, 3);
    expect(isWordHidden(state, 2, 255, 3)).toBe(false);
    expect(state.hidden).toEqual({});
  });

  it('hides a whole ayah, and brings it back', () => {
    let state = toggleHiddenAyah(EMPTY_HIFZ, 2, 255);
    expect(isWordHidden(state, 2, 255, 0)).toBe(true);
    state = toggleHiddenAyah(state, 2, 255);
    expect(state.hidden).toEqual({});
  });

  it('keeps the hidden words sorted and unique', () => {
    let state = toggleHiddenWord(EMPTY_HIFZ, 1, 1, 5);
    state = toggleHiddenWord(state, 1, 1, 2);
    state = toggleHiddenWord(state, 1, 1, 5);
    state = toggleHiddenWord(state, 1, 1, 5);
    expect(state.hidden['1:1']).toEqual([2, 5]);
  });
});

describe('stored hifz payloads', () => {
  it('keeps valid data and drops junk', () => {
    const stored = {
      plan: { surah: 2, from: 1, to: 10, perDay: 3, startedAt: today },
      progress: {
        '2:1': { memorisedAt: today, reps: 1, due: '2026-12-26' },
        '2:2': { memorisedAt: 'nope' },
        junk: { memorisedAt: today },
      },
      hidden: { '2:255': [1, 1, 2], '2:256': true, bad: true },
      hideMode: true,
    };
    const out = normaliseHifz(stored);
    expect(out.plan).toEqual(stored.plan);
    expect(Object.keys(out.progress)).toEqual(['2:1']);
    expect(out.hidden).toEqual({ '2:255': [1, 2], '2:256': true });
    expect(out.hideMode).toBe(true);
  });

  it('returns an empty state for anything unusable', () => {
    expect(normaliseHifz(undefined)).toEqual(EMPTY_HIFZ);
    expect(normaliseHifz('x')).toEqual(EMPTY_HIFZ);
    expect(normaliseHifz({ plan: { surah: 'two' } }).plan).toBeNull();
  });

  it('never invents a plan from a partial one', () => {
    const out = normaliseHifz({ plan: { surah: 2, from: 0, to: 0, perDay: 0, startedAt: 'x' } });
    expect(out.plan).toEqual({ surah: 2, from: 1, to: 1, perDay: 3, startedAt: '1970-01-01' });
  });
});
