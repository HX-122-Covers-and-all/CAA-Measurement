import { makeAutoObservable, observableRef, runInAction } from 'mobx';
import { errorMessage } from '@/services/http';
import type { PartLink } from '@/types/api';
import type { RootStore } from './RootStore';

/** A video being sent from this tab. */
class VideoUpload {
  percent = 0;
  /** Set when it stopped; `retry` continues where it ended. */
  error: string | null = null;
  readonly abort = new AbortController();
  readonly attemptId: string;
  readonly file: File;

  constructor(attemptId: string, file: File) {
    this.attemptId = attemptId;
    this.file = file;
    makeAutoObservable(this, { abort: false, attemptId: false, file: observableRef });
  }
}

/** Uploads by run id. They continue while the user works in another project. */
export class VideoUploadStore {
  private readonly uploads = new Map<string, VideoUpload>();
  private readonly root: RootStore;

  constructor(root: RootStore) {
    this.root = root;
    makeAutoObservable<this, 'root'>(this, { root: false }, { autoBind: true });
  }

  get(runId: string | null): VideoUpload | null {
    return (runId !== null && this.uploads.get(runId)) || null;
  }

  isSending(runId: string): boolean {
    return this.get(runId)?.error === null;
  }

  get isAnySending(): boolean {
    return [...this.uploads.values()].some((upload) => upload.error === null);
  }

  /** Sends the video, or the parts that are still missing. Replaces an earlier upload of the same run. */
  async start(runId: string, attemptId: string, file: File, links?: PartLink[]) {
    this.stop(runId);
    const upload = new VideoUpload(attemptId, file);
    this.uploads.set(runId, upload);
    const { signal } = upload.abort;
    try {
      await this.root.api.uploadVideo(runId, attemptId, file, {
        links,
        signal,
        onProgress: (percent) => runInAction(() => (upload.percent = percent)),
      });
      if (signal.aborted) return;
      runInAction(() => this.uploads.delete(runId));
      this.root.project.onVideoUploaded(runId);
    } catch (error) {
      if (signal.aborted) return;
      runInAction(() => (upload.error = errorMessage(error, 'Video upload failed. Please try again.')));
    }
  }

  retry(runId: string) {
    const upload = this.get(runId);
    if (upload) void this.start(runId, upload.attemptId, upload.file);
  }

  /** Stops sending and forgets the file. The server keeps the parts it already has. */
  stop(runId: string) {
    this.uploads.get(runId)?.abort.abort();
    this.uploads.delete(runId);
  }
}
