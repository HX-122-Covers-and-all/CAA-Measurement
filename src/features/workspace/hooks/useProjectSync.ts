import { useEffect } from 'react';
import { useStores } from '@/hooks/useStores';

const SYNC_INTERVAL_MS = 5000;

export function useProjectSync(runId: string | undefined) {
  const { project } = useStores();

  useEffect(() => {
    if (!runId) return;
    const sync = () => {
      if (document.visibilityState === 'visible') void project.sync(runId);
    };
    sync();
    const timer = setInterval(sync, SYNC_INTERVAL_MS);
    document.addEventListener('visibilitychange', sync);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [runId, project]);
}
