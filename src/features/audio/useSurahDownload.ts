import { useCallback, useEffect, useRef, useState } from 'react';
import { surahAudioUrls } from '../../lib/reciters';
import { cacheAudio, cachedCount, deleteAudio } from '../../lib/audioCache';
import { useSettings } from '../../app/store';

export interface SurahDownload {
  isDownloaded: boolean;
  progress: { done: number; total: number } | null;
  error: string;
  download: () => void;
  remove: () => void;
  cancel: () => void;
}

/** تحميل صوت سورة كاملة للاستماع أوفلاين (كاش المتصفح) */
export function useSurahDownload(surah: number, ayahCount: number): SurahDownload {
  const reciter = useSettings((s) => s.reciter);
  const downloaded = useSettings((s) => s.downloaded);
  const markDownloaded = useSettings((s) => s.markDownloaded);
  const clearDownloaded = useSettings((s) => s.clearDownloaded);

  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState('');
  const cancelRef = useRef(false);

  const key = `${reciter}:${surah}`;
  const isDownloaded = Boolean(downloaded[key]);

  const download = useCallback(() => {
    if (progress) return;
    const urls = surahAudioUrls(reciter, surah, ayahCount);
    cancelRef.current = false;
    setError('');
    setProgress({ done: 0, total: urls.length });

    void (async () => {
      let done = 0;
      try {
        for (const url of urls) {
          if (cancelRef.current) break;
          await cacheAudio(url);
          done += 1;
          setProgress({ done, total: urls.length });
        }
        if (!cancelRef.current) markDownloaded(key, done);
      } catch {
        setError('التحميل وقف — اتأكد من النت وحاول تاني');
      } finally {
        setProgress(null);
      }
    })();
  }, [ayahCount, key, markDownloaded, progress, reciter, surah]);

  const remove = useCallback(() => {
    const urls = surahAudioUrls(reciter, surah, ayahCount);
    clearDownloaded(key);
    void deleteAudio(urls);
  }, [ayahCount, clearDownloaded, key, reciter, surah]);

  const cancel = useCallback(() => {
    cancelRef.current = true;
  }, []);

  const checkCached = useCallback(async () => {
    const urls = surahAudioUrls(reciter, surah, ayahCount);
    const count = await cachedCount(urls);
    const store = useSettings.getState();
    if (count === urls.length) {
      // cached from an earlier session: mark it, without re-rendering on every check
      if (store.downloaded[key] !== count) store.markDownloaded(key, count);
    } else if (store.downloaded[key]) {
      // the cache lost these files: never keep claiming the surah is downloaded
      store.clearDownloaded(key);
    }
  }, [ayahCount, key, reciter, surah]);

  // أول ما الصفحة تفتح: لو الملفات موجودة في الكاش من جلسة قديمة نعلّمها
  useEffect(() => {
    void checkCached();
  }, [checkCached]);

  return { isDownloaded, progress, error, download, remove, cancel };
}
