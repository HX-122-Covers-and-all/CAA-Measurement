import type { PartLink } from '@/types/api';
import { ApiError } from './http';
import { completeUpload, getPartLinks, getUpload } from './projectsApi';

const PARALLEL_PARTS = 4;
const TRIES = 5;

export interface UploadOptions {
  /** Links that came with "create project", to save requests. */
  links?: PartLink[];
  signal: AbortSignal;
  onProgress: (percent: number) => void;
}

/** Sends a video straight to S3 in parts. Works for a new upload and to continue an old one. */
export async function uploadInParts(
  projectId: string,
  attemptId: string,
  file: File,
  { links = [], signal, onProgress }: UploadOptions,
): Promise<void> {
  const state = await getUpload(projectId, attemptId, signal);
  if (state.status === 'cancelled') throw new ApiError(409, 'This upload was cancelled.', 'UPLOAD_CLOSED');
  if (state.status !== 'uploading') return; // finished earlier

  const urls = new Map(links.map((link) => [link.part_number, link.url]));
  const sent = new Set(state.uploaded_parts);
  const waiting = Array.from({ length: state.part_count }, (_, i) => i + 1).filter((n) => !sent.has(n));

  const partOf = (n: number) => file.slice((n - 1) * state.part_size, n * state.part_size);
  const bytes = new Map([...sent].map((n) => [n, partOf(n).size]));
  const report = () => {
    const total = [...bytes.values()].reduce((sum, size) => sum + size, 0);
    onProgress(Math.floor((total / file.size) * 100));
  };
  report();

  // When one part fails for good, the other parts stop too.
  const failed = new AbortController();
  const stop = AbortSignal.any([signal, failed.signal]);

  const sendPart = async (n: number) => {
    for (let attempt = 1; ; attempt++) {
      try {
        const url = urls.get(n) ?? (await getPartLinks(projectId, attemptId, [n], stop)).parts[0].url;
        await putPart(url, partOf(n), stop, (loaded) => {
          bytes.set(n, loaded);
          report();
        });
        return;
      } catch (error) {
        const closed = error instanceof ApiError && error.code === 'UPLOAD_CLOSED';
        if (stop.aborted || closed || attempt === TRIES) throw error;
        urls.delete(n); // the link may have expired, so ask for a new one
        bytes.delete(n);
        report();
        await wait(1000 * 2 ** (attempt - 1), stop);
      }
    }
  };

  const worker = async () => {
    for (let n = waiting.shift(); n !== undefined; n = waiting.shift()) await sendPart(n);
  };
  try {
    await Promise.all(Array.from({ length: PARALLEL_PARTS }, worker));
  } catch (error) {
    failed.abort();
    throw error;
  }
  await completeUpload(projectId, attemptId, signal);
}

/** Not through axios: a signed S3 link needs a plain request, without the API's address, headers or errors. */
function putPart(url: string, part: Blob, signal: AbortSignal, onLoaded: (bytes: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const xhr = new XMLHttpRequest();
    const abort = () => xhr.abort();
    signal.addEventListener('abort', abort);
    xhr.upload.onprogress = (event) => onLoaded(event.loaded);
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onLoaded(part.size);
        resolve();
      } else {
        reject(new ApiError(xhr.status, `The file storage refused a part of the video (${xhr.status}).`, 'S3_REFUSED'));
      }
    };
    xhr.onerror = () =>
      reject(new ApiError(0, 'The upload was interrupted. Check your internet connection.', 'S3_NETWORK'));
    xhr.onabort = () => reject(signal.reason);
    xhr.onloadend = () => signal.removeEventListener('abort', abort);
    xhr.open('PUT', url);
    xhr.send(part);
  });
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const abort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort);
      resolve();
    }, ms);
    signal.addEventListener('abort', abort, { once: true });
  });
}
