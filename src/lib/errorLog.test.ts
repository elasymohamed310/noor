import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearErrors, logError, readErrors } from './errorLog';

function fakeStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
    get size() {
      return map.size;
    },
    raw: map,
  };
}

let storage: ReturnType<typeof fakeStorage>;

beforeEach(() => {
  storage = fakeStorage();
  vi.stubGlobal('localStorage', storage);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('error log', () => {
  it('keeps the newest error first', () => {
    logError('الأول', 'render');
    logError('التاني', 'window');
    const list = readErrors();
    expect(list.map((e) => e.message)).toEqual(['التاني', 'الأول']);
    expect(list[0].where).toBe('window');
  });

  it('starts empty', () => {
    expect(readErrors()).toEqual([]);
  });

  it('caps the log at 20 entries and drops the oldest', () => {
    for (let i = 0; i < 25; i += 1) logError(`خطأ ${i}`);
    const list = readErrors();
    expect(list).toHaveLength(20);
    expect(list[0].message).toBe('خطأ 24');
    expect(list.some((e) => e.message === 'خطأ 4')).toBe(false);
  });

  it('trims a very long message', () => {
    logError('ط'.repeat(900));
    expect(readErrors()[0].message).toHaveLength(300);
  });

  it('clears the log', () => {
    logError('خطأ');
    expect(readErrors()).toHaveLength(1);
    clearErrors();
    expect(readErrors()).toEqual([]);
    expect(storage.size).toBe(0);
  });

  it('survives broken JSON', () => {
    storage.raw.set('noor-errors', '{مش JSON');
    expect(readErrors()).toEqual([]);
    logError('بعد التلف');
    expect(readErrors()).toHaveLength(1);
  });

  it('ignores a stored value that is not a list', () => {
    storage.raw.set('noor-errors', JSON.stringify({ message: 'x' }));
    expect(readErrors()).toEqual([]);
  });

  it('drops rows without a message or a time', () => {
    storage.raw.set(
      'noor-errors',
      JSON.stringify([{ at: '2026-12-07T10:00:00.000Z', message: 'سليم' }, { where: 'render' }]),
    );
    expect(readErrors().map((e) => e.message)).toEqual(['سليم']);
  });
});
