import { useCallback, useEffect, useRef, useState } from 'react';
import { ayahAudioUrl, reciterById } from '../../lib/reciters';
import { cacheAudio, getCachedBlobUrl } from '../../lib/audioCache';
import { onAyahEnded, onAyahEndedInRange, type RangePlayback } from '../../lib/playback';
import { useSettings } from '../../app/store';

export interface SurahAudio {
  ayah: number | null;
  playing: boolean;
  loading: boolean;
  error: string;
  playFrom: (ayah: number) => void;
  /** loops a range of ayahs until stopped, for memorising a passage */
  playRange: (from: number, to: number) => void;
  range: RangePlayback | null;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  stop: () => void;
}

/**
 * مشغّل آية-بآية للسورة الحالية: يستمر على السورة كلها، يكرّر الآية حسب الإعداد،
 * ويجرّب الكاش الأول (أوفلاين) قبل الشبكة.
 */
export function useSurahAudio(surah: number, ayahCount: number): SurahAudio {
  const reciter = useSettings((s) => s.reciter);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobRef = useRef<string | null>(null);
  /** الآية الحالية وعدد المرات اللي خلصت منها */
  const playRef = useRef({ ayah: 1, playsDone: 0 });
  const rangeRef = useRef<RangePlayback | null>(null);
  const envRef = useRef({ surah, ayahCount, reciter });
  envRef.current = { surah, ayahCount, reciter };

  const [ayah, setAyah] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [range, setRange] = useState<RangePlayback | null>(null);

  const ensureElement = useCallback(() => {
    if (!audioRef.current) {
      const el = new Audio();
      el.preload = 'auto';
      audioRef.current = el;
    }
    return audioRef.current;
  }, []);

  const load = useCallback(
    async (target: number, playsDone = 0) => {
      const { surah: s, reciter: r, ayahCount: total } = envRef.current;
      if (target < 1 || target > total) return;
      playRef.current = { ayah: target, playsDone };
      setAyah(target);
      setError('');
      setLoading(true);

      const url = ayahAudioUrl(r, s, target);
      const cached = await getCachedBlobUrl(url).catch(() => null);
      const el = ensureElement();
      if (blobRef.current) {
        URL.revokeObjectURL(blobRef.current);
        blobRef.current = null;
      }
      if (cached) blobRef.current = cached;
      el.src = cached ?? url;

      const waitReady = () =>
        new Promise<void>((resolve) => {
          const done = () => resolve();
          el.addEventListener('canplay', done, { once: true });
          el.addEventListener('error', done, { once: true });
          window.setTimeout(done, 5000);
        });

      // warm the next ayah in the background so the gap between ayahs stays short
      // (best effort, only on a connection that is already working; failures are ignored)
      if (target < total) {
        const nextUrl = ayahAudioUrl(r, s, target + 1);
        void cacheAudio(nextUrl).catch(() => undefined);
      }

      try {
        await el.play();
      } catch {
        await waitReady();
        try {
          await el.play();
        } catch {
          setError('المتصفح منع التشغيل التلقائي — دوس تشغيل');
        }
      } finally {
        setLoading(false);
      }
    },
    [ensureElement],
  );

  useEffect(() => {
    const el = ensureElement();
    let lastEnded = 0;

    const onEnded = () => {
      const now = Date.now();
      if (now - lastEnded < 300) return;
      lastEnded = now;

      // a range loop takes precedence over the repeat setting: it repeats the passage, not the ayah
      if (rangeRef.current) {
        const step = onAyahEndedInRange(playRef.current.ayah, rangeRef.current);
        if (step.type === 'next') void load(step.ayah);
        return;
      }

      const { repeat } = useSettings.getState();
      const step = onAyahEnded({
        ayah: playRef.current.ayah,
        playsDone: playRef.current.playsDone,
        repeat,
        total: envRef.current.ayahCount,
      });

      if (step.type === 'repeat') {
        void load(step.ayah, step.playsDone);
        return;
      }
      if (step.type === 'next') {
        void load(step.ayah);
        return;
      }
      playRef.current = { ayah: 1, playsDone: 0 };
      setAyah(null);
      setPlaying(false);
    };

    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onError = () => {
      setError('مفيش نت أو الملف مش متاح');
      setLoading(false);
      setPlaying(false);
    };

    el.addEventListener('ended', onEnded);
    el.addEventListener('play', onPlay);
    el.addEventListener('pause', onPause);
    el.addEventListener('error', onError);
    return () => {
      el.removeEventListener('ended', onEnded);
      el.removeEventListener('play', onPlay);
      el.removeEventListener('pause', onPause);
      el.removeEventListener('error', onError);
    };
  }, [ensureElement, load]);

  useEffect(
    () => () => {
      const el = audioRef.current;
      if (el) {
        el.pause();
        el.removeAttribute('src');
      }
      if (blobRef.current) URL.revokeObjectURL(blobRef.current);
    },
    [],
  );

  const playFrom = useCallback((target: number) => {
    rangeRef.current = null;
    setRange(null);
    void load(target);
  }, [load]);

  const playRange = useCallback(
    (from: number, to: number) => {
      const safeFrom = Math.max(1, Math.min(from, to));
      const safeTo = Math.max(safeFrom, Math.max(from, to));
      const next = { from: safeFrom, to: safeTo };
      rangeRef.current = next;
      setRange(next);
      void load(safeFrom);
    },
    [load],
  );

  const toggle = useCallback(() => {
    const el = audioRef.current;
    if (!el || ayah === null) {
      void load(1);
      return;
    }
    if (el.paused) void el.play().catch(() => setError('مش قادر يشغّل'));
    else el.pause();
  }, [ayah, load]);

  const next = useCallback(() => {
    void load(Math.min(playRef.current.ayah + 1, envRef.current.ayahCount));
  }, [load]);

  const prev = useCallback(() => {
    void load(Math.max(playRef.current.ayah - 1, 1));
  }, [load]);

  // lock screen / notification shade controls (where the WebView supports the Media Session API)
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    const el = audioRef.current;
    if (ayah === null) {
      ms.metadata = null;
      return;
    }
    ms.metadata = new MediaMetadata({
      title: `آية ${ayah}`,
      artist: reciterById(reciter).name,
      album: `سورة رقم ${surah}`,
    });
    ms.playbackState = playing ? 'playing' : 'paused';
    ms.setActionHandler('play', () => void el?.play());
    ms.setActionHandler('pause', () => el?.pause());
    ms.setActionHandler('nexttrack', () => next());
    ms.setActionHandler('previoustrack', () => prev());
    return () => {
      ms.setActionHandler('play', null);
      ms.setActionHandler('pause', null);
      ms.setActionHandler('nexttrack', null);
      ms.setActionHandler('previoustrack', null);
    };
  }, [ayah, playing, reciter, surah, next, prev]);

  const stop = useCallback(() => {
    rangeRef.current = null;
    setRange(null);
    const el = audioRef.current;
    if (el) {
      el.pause();
      el.removeAttribute('src');
      el.load();
    }
    if (blobRef.current) {
      URL.revokeObjectURL(blobRef.current);
      blobRef.current = null;
    }
    playRef.current = { ayah: 1, playsDone: 0 };
    setAyah(null);
    setPlaying(false);
    setLoading(false);
  }, []);

  return { ayah, playing, loading, error, playFrom, playRange, range, toggle, next, prev, stop };
}
