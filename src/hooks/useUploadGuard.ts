import { useEffect } from 'react';
import { useStores } from './useStores';

/** Asks before the tab closes while a video is uploading. Call it from an observer component. */
export function useUploadGuard() {
  const { isAnySending } = useStores().uploads;

  useEffect(() => {
    if (!isAnySending) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isAnySending]);
}
