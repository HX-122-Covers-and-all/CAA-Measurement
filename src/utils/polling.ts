import { isProcessingStatus, type RunStatus } from '@/types/api';

const WORKING_MS = 5_000;
/** A video can wait in the queue for hours, so ask less often. */
const QUEUED_MS = 30_000;

/** How long to wait before asking for this status again, or null when it will not change by itself. */
export function pollDelay(status: RunStatus | null): number | null {
  if (!isProcessingStatus(status)) return null;
  return status === 'queued' ? QUEUED_MS : WORKING_MS;
}

/** Waits `ms`, and then until the tab is visible. Rejects when `signal` aborts. */
export function waitForNextPoll(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const cleanUp = () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', continueIfVisible);
      signal.removeEventListener('abort', onAbort);
    };
    const continueIfVisible = () => {
      if (document.visibilityState !== 'visible') return;
      cleanUp();
      resolve();
    };
    const onAbort = () => {
      cleanUp();
      reject(new DOMException('Polling cancelled', 'AbortError'));
    };
    const timer = setTimeout(() => {
      document.addEventListener('visibilitychange', continueIfVisible);
      continueIfVisible();
    }, ms);
    signal.addEventListener('abort', onAbort, { once: true });
    if (signal.aborted) onAbort();
  });
}
