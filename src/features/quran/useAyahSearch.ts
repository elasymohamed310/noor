import { useCallback, useEffect, useRef, useState } from 'react';
import type { SearchHit } from '../../types';
import type { QuranData } from '../../types';

export function useAyahSearch(data: QuranData | null) {
  const workerRef = useRef<Worker | null>(null);
  const requestId = useRef(0);
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [total, setTotal] = useState(0);
  const [ready, setReady] = useState(false);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!data) return;
    const worker = new Worker(new URL('../../workers/search.worker.ts', import.meta.url), {
      type: 'module',
    });
    workerRef.current = worker;
    worker.addEventListener('message', (event) => {
      const message = event.data as
        | { type: 'ready'; count: number }
        | { type: 'results'; id: number; hits: SearchHit[]; total: number };
      if (message.type === 'ready') setReady(true);
      if (message.type === 'results' && message.id === requestId.current) {
        setHits(message.hits);
        setTotal(message.total);
        setSearching(false);
      }
    });
    worker.postMessage({ type: 'init', data });
    return () => {
      worker.terminate();
      workerRef.current = null;
      setReady(false);
    };
  }, [data]);

  const search = useCallback((query: string) => {
    if (!workerRef.current) return;
    const id = ++requestId.current;
    setSearching(true);
    workerRef.current.postMessage({ type: 'search', id, query });
  }, []);

  const clear = useCallback(() => {
    requestId.current++;
    setHits([]);
    setTotal(0);
    setSearching(false);
  }, []);

  return { hits, total, ready, searching, search, clear };
}
