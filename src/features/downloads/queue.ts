import { create } from 'zustand';
import { surahAudioUrls } from '../../lib/reciters';
import { cacheAudio, cachedCount, deleteAudio } from '../../lib/audioCache';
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
  cancelled: boolean;
  enqueue: (surahs: number[]) => void;
  cancel: () => void;
  remove: (surah: number) => Promise<void>;
  refresh: () => Promise<void>;
}

const CONCURRENCY = 3;

async function downloadSurah(surah: number, onProgress: (job: Job) => void, isCancelled: () => boolean) {
  const reciter = useSettings.getState().reciter;
  const data = await loadQuran();
  const count = data.surahs[surah - 1].ayahs.length;
  const urls = surahAudioUrls(reciter, surah, count);
  const job: Job = { surah, done: 0, total: urls.length };
  onProgress({ ...job });
  let next = 0;
  const worker = async () => {
    while (next < urls.length && !isCancelled()) {
      const url = urls[next++];
      await cacheAudio(url);
      job.done++;
      onProgress({ ...job });
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  if (!isCancelled() && job.done === urls.length) {
    useSettings.getState().markDownloaded(`${reciter}:${surah}`, urls.length);
  }
}

export const useDownloadQueue = create<QueueState>((set, get) => ({
  running: false,
  current: null,
  queued: [],
  error: '',
  cancelled: false,

  enqueue: (surahs) => {
    const reciter = useSettings.getState().reciter;
    const downloaded = useSettings.getState().downloaded;
    const fresh = surahs.filter(
      (s) => !downloaded[`${reciter}:${s}`] && !get().queued.includes(s) && get().current?.surah !== s,
    );
    if (!fresh.length) return;
    set((st) => ({ queued: [...st.queued, ...fresh], error: '', cancelled: false }));
    if (get().running) return;
    set({ running: true });
    void (async () => {
      try {
        void navigator.storage?.persist?.();
        while (get().queued.length && !get().cancelled) {
          const [surah, ...rest] = get().queued;
          set({ queued: rest });
          await downloadSurah(surah, (job) => set({ current: job }), () => get().cancelled);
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
    const { reciter, markDownloaded, clearDownloaded } = useSettings.getState();
    const data = await loadQuran();
    for (const s of data.surahs) {
      const urls = surahAudioUrls(reciter, s.n, s.ayahs.length);
      const have = await cachedCount(urls);
      if (have === urls.length) markDownloaded(`${reciter}:${s.n}`, have);
      else clearDownloaded(`${reciter}:${s.n}`);
    }
  },
}));
