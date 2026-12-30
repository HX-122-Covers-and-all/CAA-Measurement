import { useEffect } from 'react';
import { useStores } from '@/hooks/useStores';

/** Loads the test data list on mount, and again when the tab regains focus. */
export function useTestProjectsPage() {
  const { testProjects } = useStores();

  useEffect(() => {
    // Returning to the page: keep showing the cached rows and refresh them in the background.
    void testProjects.load(testProjects.hasLoaded ? undefined : 0, testProjects.hasLoaded);
    const refresh = () => {
      if (document.visibilityState === 'visible' && !testProjects.isLoading) void testProjects.load(undefined, true);
    };
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [testProjects]);
}
