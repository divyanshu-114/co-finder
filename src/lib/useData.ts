import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';

/**
 * Load data when the screen comes into focus (so it's fresh after navigating back),
 * with pull-to-refresh and error state. `deps` are the values the loader depends on
 * (e.g. a route id); data reloads when they change.
 */
export function useFocusData<T>(loader: () => Promise<T>, deps: readonly unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const requestId = useRef(0);
  const loaderRef = useRef(loader);
  const depKey = JSON.stringify(deps);

  // Always call the latest loader without re-subscribing on every render.
  useEffect(() => {
    loaderRef.current = loader;
  });

  const run = useCallback(async (mode: 'refresh' | 'silent') => {
    const id = ++requestId.current;
    if (mode === 'refresh') setRefreshing(true);
    try {
      const result = await loaderRef.current();
      if (id !== requestId.current) return; // a newer request finished first
      setData(result);
      setError(null);
    } catch (e) {
      if (id !== requestId.current) return;
      setError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      if (id === requestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      run('silent');
      // depKey isn't read here on purpose: it re-runs the load when the loader's inputs change.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [run, depKey]),
  );

  return {
    data,
    error,
    loading: loading && data === null,
    refreshing,
    refresh: () => run('refresh'),
    reload: () => run('silent'),
  };
}
