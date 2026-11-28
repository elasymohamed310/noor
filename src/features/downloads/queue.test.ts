import { beforeEach, describe, expect, it, vi } from 'vitest';

const cacheAudio = vi.fn();
vi.mock('../../lib/audioCache', () => ({
  cacheAudio: (...a: unknown[]) => cacheAudio(...a),
  cachedCount: vi.fn().mockResolvedValue(0),
  deleteAudio: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('../../lib/retry', () => ({
  withRetry: async (fn: () => Promise<unknown>) => fn(),
}));
vi.mock('../quran/useQuran', () => ({
  loadQuran: () =>
    Promise.resolve({
      surahs: Array.from({ length: 114 }, (_, i) => ({ n: i + 1, ayahs: Array.from({ length: 10 }, () => ({})) })),
    }),
}));

import { useDownloadQueue } from './queue';
import { useSettings } from '../../app/store';

const waitIdle = async () => {
  for (let i = 0; i < 200 && useDownloadQueue.getState().running; i++) await new Promise((r) => setTimeout(r, 5));
};

describe('download queue (TECH-08)', () => {
  beforeEach(() => {
    cacheAudio.mockReset();
    useSettings.setState({ downloaded: {} });
    useDownloadQueue.setState({ running: false, current: null, queued: [], error: '', failedSurahs: [], cancelled: false });
  });

  it('keeps going after one failed ayah and reports the incomplete surah', async () => {
    cacheAudio.mockImplementation((url: string) =>
      url.endsWith('001003.mp3') ? Promise.reject(new Error('x')) : Promise.resolve(1),
    );
    useDownloadQueue.getState().enqueue([1, 2]);
    await waitIdle();
    const st = useDownloadQueue.getState();
    const reciter = useSettings.getState().reciter;
    expect(st.failedSurahs).toEqual([1]);
    expect(st.error).toContain('1 سورة ناقصة');
    expect(useSettings.getState().downloaded[`${reciter}:1`]).toBeUndefined();
    expect(useSettings.getState().downloaded[`${reciter}:2`]).toBe(10);
    expect(cacheAudio).toHaveBeenCalledTimes(20);
  });

  it('stops the whole queue when the connection looks down', async () => {
    cacheAudio.mockRejectedValue(new Error('offline'));
    useDownloadQueue.getState().enqueue([1, 2, 3]);
    await waitIdle();
    const st = useDownloadQueue.getState();
    expect(st.error).toContain('وقفت التحميل');
    expect(cacheAudio.mock.calls.length).toBeLessThan(30);
    expect(st.running).toBe(false);
  });
});
