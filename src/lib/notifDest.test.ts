import { describe, expect, it } from 'vitest';
import {
  CALENDAR_DEST,
  HOME_DEST,
  KHATMA_DEST,
  adhkarDest,
  destPath,
  parseNotifDest,
  sectionFromHash,
} from './notifDest';

describe('notification destinations', () => {
  it('reads back what the planner wrote', () => {
    expect(parseNotifDest(HOME_DEST)).toEqual({ dest: 'home' });
    expect(parseNotifDest(adhkarDest(4))).toEqual({ dest: 'adhkar', sectionIndex: 4 });
    expect(parseNotifDest(KHATMA_DEST)).toEqual({ dest: 'khatma' });
    expect(parseNotifDest(CALENDAR_DEST)).toEqual({ dest: 'calendar' });
  });

  it('falls back to the home screen for anything unusable', () => {
    // an older build's notification, or one made by hand
    expect(parseNotifDest(undefined)).toEqual(HOME_DEST);
    expect(parseNotifDest(null)).toEqual(HOME_DEST);
    expect(parseNotifDest('adhkar')).toEqual(HOME_DEST);
    expect(parseNotifDest({})).toEqual(HOME_DEST);
    expect(parseNotifDest({ dest: 'unknown' })).toEqual(HOME_DEST);
    expect(parseNotifDest({ dest: 'adhkar' })).toEqual(HOME_DEST);
    expect(parseNotifDest({ dest: 'adhkar', sectionIndex: -1 })).toEqual(HOME_DEST);
    expect(parseNotifDest({ dest: 'adhkar', sectionIndex: 1.5 })).toEqual(HOME_DEST);
    expect(parseNotifDest({ dest: 'adhkar', sectionIndex: '2' })).toEqual(HOME_DEST);
  });

  it('never writes a negative or fractional section', () => {
    expect(adhkarDest(-3)).toEqual({ dest: 'adhkar', sectionIndex: 0 });
    expect(adhkarDest(2.7)).toEqual({ dest: 'adhkar', sectionIndex: 2 });
    expect(adhkarDest(Number.NaN)).toEqual({ dest: 'adhkar', sectionIndex: 0 });
  });

  it('maps to the app paths', () => {
    expect(destPath(HOME_DEST)).toBe('/');
    expect(destPath(adhkarDest(3))).toBe('/adhkar?section=3');
    expect(destPath(KHATMA_DEST)).toBe('/khatma');
    expect(destPath(CALENDAR_DEST)).toBe('/calendar');
    // a plan built by hand, or an old stored one, has no destination
    expect(destPath(undefined)).toBe('/');
    expect(destPath(null)).toBe('/');
  });
});

describe('the adhkar section a hash asks for', () => {
  it('reads the section out of a hash router location', () => {
    expect(sectionFromHash('#/adhkar?section=3')).toBe(3);
    expect(sectionFromHash('#/adhkar?section=0')).toBe(0);
    expect(sectionFromHash('#/adhkar?other=1&section=6')).toBe(6);
  });

  it('is null when the hash does not ask for a section', () => {
    expect(sectionFromHash('')).toBeNull();
    expect(sectionFromHash('#/adhkar')).toBeNull();
    expect(sectionFromHash('#/adhkar?section=')).toBeNull();
    expect(sectionFromHash('#/adhkar?section=-2')).toBeNull();
    expect(sectionFromHash('#/adhkar?section=abc')).toBeNull();
    expect(sectionFromHash('#/adhkar?section=1.5')).toBeNull();
  });
});
