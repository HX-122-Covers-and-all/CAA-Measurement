import { useEffect } from 'react';
import { useStores } from './useStores';

const REFRESH_INTERVAL_MS = 5000;

/** Loads all runs on mount, then keeps them fresh while something is processing or the tab regains focus. */
export function useRunsRefresh() {
  const { projects } = useStores();

  useEffect(() => {
    // Returning to a page: keep the rows on screen and refresh them in the background.
    void projects.load(projects.hasLoaded);
    const refresh = () => {
      if (document.visibilityState === 'visible' && !projects.isLoading) void projects.load(true);
    };
    const timer = setInterval(() => {
      if (projects.hasActiveRuns) refresh();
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
