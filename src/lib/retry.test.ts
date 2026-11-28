import { describe, expect, it, vi } from 'vitest';
import { withRetry } from './retry';

const noSleep = () => Promise.resolve();

describe('withRetry (TECH-08)', () => {
  it('returns the value without retrying on success', async () => {
    const fn = vi.fn().mockResolvedValue(5);
    expect(await withRetry(fn, { retries: 3, baseDelayMs: 10, sleep: noSleep })).toBe(5);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('retries and succeeds, with doubling delays', async () => {
    const fn = vi.fn().mockRejectedValueOnce(new Error('a')).mockRejectedValueOnce(new Error('b')).mockResolvedValue('ok');
    const delays: number[] = [];
    const sleep = (ms: number) => {
      delays.push(ms);
      return Promise.resolve();
    };
    expect(await withRetry(fn, { retries: 3, baseDelayMs: 100, sleep })).toBe('ok');
    expect(delays).toEqual([100, 200]);
  });

  it('throws the last error after all retries', async () => {
    const fn = vi.fn().mockRejectedValue(new Error('boom'));
    await expect(withRetry(fn, { retries: 2, baseDelayMs: 1, sleep: noSleep })).rejects.toThrow('boom');
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('stops retrying when asked to (cancel)', async () => {
    const fn = vi.fn().mockRejectedValue(new Error('x'));
    await expect(withRetry(fn, { retries: 5, baseDelayMs: 1, sleep: noSleep, shouldStop: () => true })).rejects.toThrow('x');
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
