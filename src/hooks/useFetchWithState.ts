import { useCallback, useEffect, useRef, useState } from 'react';
import { useNetworkStatus } from '@/src/hooks/useNetworkStatus';

type UseFetchWithStateOptions<T> = {
  cacheKey: string;
  fetcher: () => Promise<T>;
  fallbackData?: T;
  enabled?: boolean;
};

export function useFetchWithState<T>({
  cacheKey,
  fetcher,
  fallbackData,
  enabled = true,
}: UseFetchWithStateOptions<T>) {
  const { isOnline } = useNetworkStatus();
  const fetcherRef = useRef(fetcher);
  const fallbackRef = useRef(fallbackData);
  useEffect(() => {
    fetcherRef.current = fetcher;
  }, [fetcher]);
  useEffect(() => {
    fallbackRef.current = fallbackData;
  }, [fallbackData]);

  const [data, setData] = useState<T | undefined>(() => {
    const cached = localStorage.getItem(cacheKey);
    if (!cached) return fallbackData;
    try {
      return JSON.parse(cached) as T;
    } catch {
      return fallbackData;
    }
  });
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState('');
  const [fromCache, setFromCache] = useState(false);

  const run = useCallback(async () => {
    if (!enabled) return;
    if (!isOnline) {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        try {
          setData(JSON.parse(cached) as T);
          setFromCache(true);
          setError('');
        } catch {
          setError('You are offline. Showing saved data when available.');
        }
      } else {
        setError('You are offline. Showing saved data when available.');
      }
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const result = await fetcherRef.current();
      setData(result);
      setFromCache(false);
      localStorage.setItem(cacheKey, JSON.stringify(result));
    } catch {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        try {
          setData(JSON.parse(cached) as T);
          setFromCache(true);
          setError('Something went wrong. Showing previously saved data.');
        } catch {
          setError('Something went wrong. Please try again.');
          if (fallbackRef.current !== undefined) setData(fallbackRef.current);
        }
      } else {
        setError('Something went wrong. Please try again.');
        if (fallbackRef.current !== undefined) setData(fallbackRef.current);
      }
    } finally {
      setLoading(false);
    }
  }, [cacheKey, enabled, isOnline]);

  useEffect(() => {
    void run();
  }, [run]);

  return { data, setData, loading, error, fromCache, refetch: run, isOnline };
}

