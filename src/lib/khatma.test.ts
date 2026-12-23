import { describe, expect, it } from 'vitest';
import {
  daysBetween,
  finishBy,
  firstUnreadPage,
  nextUnreadPages,
  portionFor,
  streak,
  type KhatmaPlan,
} from './khatma';

const plan = (over: Partial<KhatmaPlan> = {}): KhatmaPlan => ({
  startedAt: '2026-12-01',
  targetDays: 30,
  read: [],
  log: {},
  completed: 0,
  ...over,
});

describe('khatma helpers', () => {
  it('counts consecutive days, today empty does not break', () => {
    const log = { '2026-11-27': 3, '2026-11-26': 1, '2026-11-24': 5 };
    expect(streak(log, '2026-11-28')).toBe(2);
    expect(streak({ ...log, '2026-11-28': 2 }, '2026-11-28')).toBe(3);
    expect(streak({}, '2026-11-28')).toBe(0);
  });

  it('days between', () => {
    expect(daysBetween('2026-11-01', '2026-11-28')).toBe(27);
  });

  it('hands out the next unread pages in order', () => {
    expect(nextUnreadPages([], 3)).toEqual([1, 2, 3]);
    expect(nextUnreadPages([1, 2, 4], 2)).toEqual([3, 5]);
    expect(nextUnreadPages(Array.from({ length: 603 }, (_, i) => i + 1), 5)).toEqual([604]);
  });

  it('first unread page skips what is already read', () => {
    expect(firstUnreadPage([])).toBe(1);
    expect(firstUnreadPage([1, 2, 3])).toBe(4);
  });

  it('splits the remaining pages over the days left', () => {
    const p = portionFor(plan(), '2026-12-01');
    expect(p.remaining).toBe(604);
    expect(p.target).toBe(Math.ceil(604 / 30));
    expect(p.pages.length).toBe(p.target);
    expect(p.pages[0]).toBe(1);
    expect(p.complete).toBe(false);
  });

  it('shrinks the daily portion as the plan advances', () => {
    const read = Array.from({ length: 300 }, (_, i) => i + 1);
    const p = portionFor(plan({ read, log: { '2026-12-11': 0 } }), '2026-12-11');
    expect(p.remaining).toBe(304);
    expect(p.daysLeft).toBe(20);
    expect(p.target).toBe(Math.ceil(304 / 20));
    expect(p.pages[0]).toBe(301);
  });

  it('marks today done only when the portion is covered', () => {
    const p = portionFor(plan({ log: { '2026-12-02': 5 } }), '2026-12-02');
    expect(p.doneToday).toBe(5);
    expect(p.doneTodayEnough).toBe(false);
    const covered = portionFor(plan({ log: { '2026-12-02': p.target } }), '2026-12-02');
    expect(covered.doneTodayEnough).toBe(true);
  });

  it('reports how far behind the plan is', () => {
    // day 5 of 30 with nothing read: the plan expected 81 pages by now
    expect(portionFor(plan(), '2026-12-05').behind).toBe(81);
    // caught up: everything the plan expects by day 10 is read
    const caughtUp = Array.from({ length: 202 }, (_, i) => i + 1);
    expect(portionFor(plan({ read: caughtUp }), '2026-12-10').behind).toBe(0);
    expect(portionFor(plan({ read: [1, 2, 3] }), '2026-12-10').behind).toBe(179);
  });

  it('never asks for more pages than are left', () => {
    const read = Array.from({ length: 602 }, (_, i) => i + 1);
    const p = portionFor(plan({ read }), '2026-12-29');
    expect(p.remaining).toBe(2);
    expect(p.daysLeft).toBe(2);
    expect(p.target).toBe(1);
    expect(p.pages).toEqual([603]);
  });

  it('finishes when everything is read', () => {
    const read = Array.from({ length: 604 }, (_, i) => i + 1);
    const p = portionFor(plan({ read }), '2026-12-20');
    expect(p.complete).toBe(true);
    expect(p.pages).toEqual([]);
    expect(p.doneTodayEnough).toBe(true);
  });

  it('finish date follows the plan length', () => {
    expect(finishBy(plan({ startedAt: '2026-12-01', targetDays: 30 }))).toBe('2026-12-30');
    expect(finishBy(plan({ startedAt: '2026-12-01', targetDays: 1 }))).toBe('2026-12-01');
  });
});
