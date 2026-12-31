import { useEffect } from 'react';
import { useStores } from './useStores';

const REFRESH_INTERVAL_MS = 5000;
const IDLE_REFRESH_INTERVAL_MS = 30_000;

/** Loads all projects and keeps them up to date. */
export function useRunsRefresh() {
  const { projects } = useStores();

  useEffect(() => {
    // Returning to a page: keep the rows on screen and refresh them in the background.
    void projects.load(projects.hasLoaded);
    const refresh = () => {
      if (document.visibilityState === 'visible' && !projects.isLoading) void projects.load(true);
    };
    let lastRefresh = Date.now();
    const timer = setInterval(() => {
      if (!projects.hasActiveRuns && Date.now() - lastRefresh < IDLE_REFRESH_INTERVAL_MS) return;
      lastRefresh = Date.now();
      refresh();
    }, REFRESH_INTERVAL_MS);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [projects]);
}
