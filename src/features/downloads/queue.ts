import { create } from 'zustand';
import { surahAudioUrls } from '../../lib/reciters';
import { cacheAudio, cachedCount, deleteAudio } from '../../lib/audioCache';
import { withRetry } from '../../lib/retry';
import { reconcileDownloaded } from '../../lib/downloaded';
import { useSettings } from '../../app/store';
import { loadQuran } from '../quran/useQuran';

interface Job {
  surah: number;
  done: number;
  total: number;
}

interface QueueState {
  running: boolean;
  current: Job | null;
  queued: number[];
  error: string;
  /** surahs that finished with at least one ayah that could not be downloaded */
  failedSurahs: number[];
  cancelled: boolean;
  enqueue: (surahs: number[]) => void;
  cancel: () => void;
  remove: (surah: number) => Promise<void>;
  refresh: () => Promise<void>;
}

const CONCURRENCY = 3;
const RETRIES = 3;
const BASE_DELAY_MS = 1500;
/** After this many ayahs fail in one surah the connection is probably down: stop instead of retrying thousands of files. */
const MAX_FAILS_PER_SURAH = 5;

export const shouldAbortQueue = (failedInSurah: number) => failedInSurah >= MAX_FAILS_PER_SURAH;

/** Downloads one surah. A failed ayah is retried, then skipped; returns how many ayahs still failed. */
async function downloadSurah(
  surah: number,
  onProgress: (job: Job) => void,
  isCancelled: () => boolean,
): Promise<number> {
  const reciter = useSettings.getState().reciter;
  const data = await loadQuran();
  const count = data.surahs[surah - 1].ayahs.length;
  const urls = surahAudioUrls(reciter, surah, count);
  const job: Job = { surah, done: 0, total: urls.length };
  onProgress({ ...job });
  let next = 0;
  let failed = 0;
  const worker = async () => {
    while (next < urls.length && !isCancelled() && !shouldAbortQueue(failed)) {
      const url = urls[next++];
      try {
        await withRetry(() => cacheAudio(url), {
          retries: RETRIES,
          baseDelayMs: BASE_DELAY_MS,
          shouldStop: isCancelled,
        });
        job.done++;
      } catch {
        failed++;
      }
      onProgress({ ...job });
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  if (!isCancelled() && job.done === urls.length) {
    useSettings.getState().markDownloaded(`${reciter}:${surah}`, urls.length);
  }
  return failed;
}

export const useDownloadQueue = create<QueueState>((set, get) => ({
  running: false,
  current: null,
  queued: [],
  error: '',
  failedSurahs: [],
  cancelled: false,

  enqueue: (surahs) => {
    const reciter = useSettings.getState().reciter;
    const downloaded = useSettings.getState().downloaded;
    const fresh = surahs.filter(
      (s) => !downloaded[`${reciter}:${s}`] && !get().queued.includes(s) && get().current?.surah !== s,
    );
    if (!fresh.length) return;
    set((st) => ({ queued: [...st.queued, ...fresh], error: '', failedSurahs: [], cancelled: false }));
    if (get().running) return;
    set({ running: true });
    void (async () => {
      try {
        void navigator.storage?.persist?.();
        while (get().queued.length && !get().cancelled) {
          const [surah, ...rest] = get().queued;
          set({ queued: rest });
          const failed = await downloadSurah(surah, (job) => set({ current: job }), () => get().cancelled);
          if (failed > 0 && !get().cancelled) set((st) => ({ failedSurahs: [...st.failedSurahs, surah] }));
          if (shouldAbortQueue(failed)) {
            set({ error: 'النت واضح إنه ضعيف أو قاطع، وقفت التحميل. اللي اتحمّل اتحفظ، كمّل تاني لما النت يرجع.' });
            return;
          }
        }
        const failedSurahs = get().failedSurahs;
        if (failedSurahs.length && !get().cancelled) {
          set({
            error: `فيه ${failedSurahs.length} سورة ناقصة (ملفات متحملتش). اللي اتحمّل اتحفظ، دوس تحميل تاني للسور الناقصة.`,
          });
        }
      } catch {
        set({ error: 'التحميل وقف. اتأكد من النت وكمّل تاني (اللي اتحمّل اتحفظ).' });
      } finally {
        set({ running: false, current: null, queued: [] });
      }
    })();
  },

  cancel: () => set({ cancelled: true, queued: [] }),

  remove: async (surah) => {
    const reciter = useSettings.getState().reciter;
    const data = await loadQuran();
    const urls = surahAudioUrls(reciter, surah, data.surahs[surah - 1].ayahs.length);
    useSettings.getState().clearDownloaded(`${reciter}:${surah}`);
    await deleteAudio(urls);
  },

  /** Re-check the browser cache so the list matches what is really stored. */
  refresh: async () => {
    const { reciter, downloaded, setDownloaded } = useSettings.getState();
    const data = await loadQuran();
    const cached: Record<string, number> = {};
    const marks = { ...downloaded };
    for (const s of data.surahs) {
      const key = `${reciter}:${s.n}`;
      const have = await cachedCount(surahAudioUrls(reciter, s.n, s.ayahs.length));
      cached[key] = have;
      if (have === s.ayahs.length) marks[key] = have;
    }
    // A mark survives only while every ayah is still cached (A8).
    setDownloaded(reconcileDownloaded(marks, cached).marks);
  },
}));
