import { useEffect, useState } from 'react';
import type { QuranData } from '../../types';

let cache: Promise<QuranData> | null = null;

export function loadQuran(): Promise<QuranData> {
  cache ??= fetch(`${import.meta.env.BASE_URL}data/quran.json`).then((res) => {
    if (!res.ok) throw new Error('failed to load quran data');
    return res.json() as Promise<QuranData>;
  });
  return cache;
}

export function useQuran() {
  const [data, setData] = useState<QuranData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    loadQuran()
      .then((d) => alive && setData(d))
      .catch(() => alive && setError('مش قادر أحمّل المصحف. جرّب تعيد تحميل الصفحة.'));
    return () => {
      alive = false;
    };
  }, []);

  return { data, error, loading: !data && !error };
}
