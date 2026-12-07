import { useCallback, useEffect, useRef, useState } from 'react';
import type { SearchHit } from '../../types';
import type { QuranData } from '../../types';

/** Results per page; "load more" asks the worker for the next slice. */
export const SEARCH_PAGE = 60;

export function useAyahSearch(data: QuranData | null) {
  const workerRef = useRef<Worker | null>(null);
  const requestId = useRef(0);
  const queryRef = useRef('');
  const limitRef = useRef(SEARCH_PAGE);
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
    queryRef.current = query;
    limitRef.current = SEARCH_PAGE;
    const id = ++requestId.current;
    setSearching(true);
    workerRef.current.postMessage({ type: 'search', id, query, limit: limitRef.current });
  }, []);

  /** Asks for the next page of the same query. */
  const loadMore = useCallback(() => {
    if (!workerRef.current || !queryRef.current) return;
    limitRef.current += SEARCH_PAGE;
    const id = ++requestId.current;
    setSearching(true);
    workerRef.current.postMessage({ type: 'search', id, query: queryRef.current, limit: limitRef.current });
  }, []);

  const clear = useCallback(() => {
    requestId.current++;
    queryRef.current = '';
    limitRef.current = SEARCH_PAGE;
    setHits([]);
    setTotal(0);
    setSearching(false);
  }, []);

  return { hits, total, ready, searching, search, loadMore, clear };
}
