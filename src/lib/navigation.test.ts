import { describe, expect, it } from 'vitest';
import { BOTTOM_NAV, HOME_ALL, HOME_MORE, HOME_PRIMARY } from './navigation';

describe('navigation model', () => {
  it('keeps the bottom bar at five destinations', () => {
    expect(BOTTOM_NAV).toHaveLength(5);
  });

  it('keeps qibla and settings reachable from the bar', () => {
    const targets = BOTTOM_NAV.map((item) => item.to);
    expect(targets).toContain('/qibla');
    expect(targets).toContain('/settings');
  });

  it('reaches every other bar destination from the home screen as well', () => {
    const home = new Set(HOME_ALL.map((item) => item.to));
    for (const item of BOTTOM_NAV) {
      if (item.to === '/') continue; // the home screen itself
      expect(home.has(item.to)).toBe(true);
    }
  });

  it('gives khatma, bookmarks, the month table and the calendar a visible path', () => {
    const home = new Set(HOME_ALL.map((item) => item.to));
    for (const path of ['/khatma', '/bookmarks', '/times', '/calendar']) expect(home.has(path)).toBe(true);
  });

  it('keeps the first screen to a few actions and the rest behind one list', () => {
    expect(HOME_PRIMARY.length).toBeLessThanOrEqual(4);
    expect(HOME_MORE.length).toBeGreaterThan(0);
  });

  it('never repeats a destination twice on the home screen', () => {
    const targets = HOME_ALL.map((item) => item.to);
    expect(new Set(targets).size).toBe(targets.length);
  });
});
