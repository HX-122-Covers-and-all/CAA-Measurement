import { makeAutoObservable, observableRef, runInAction } from 'mobx';
import { ApiError, errorMessage, isAbortError } from '@/services/http';
import { VIDEO_TOO_LARGE } from '@/utils/videoFile';
import type { RootStore } from './RootStore';

interface Upload {
  abort: AbortController;
  progress: number;
}

/** Videos uploading from this tab, by run id. They keep going while the user moves between pages. */
export class UploadsStore {
  private active: Record<string, Upload> = {};
  private errors: Record<string, string> = {};

  private readonly root: RootStore;

  constructor(root: RootStore) {
    this.root = root;
    makeAutoObservable<this, 'root' | 'active' | 'errors'>(
      this,
      { root: false, active: observableRef, errors: observableRef },
      { autoBind: true },
    );
  }

  get hasActive(): boolean {
    return Object.keys(this.active).length > 0;
  }

  /** 0–100 while the run's video uploads, otherwise null. */
  progress(runId: string | null): number | null {
    return runId ? (this.active[runId]?.progress ?? null) : null;
  }

  isUploading(runId: string | null): boolean {
    return !!runId && runId in this.active;
  }

  error(runId: string): string | null {
    return this.errors[runId] ?? null;
  }

  cancel(runId: string) {
    this.active[runId]?.abort.abort();
    this.remove(runId);
  }

  async start(runId: string, video: File) {
    if (this.isUploading(runId)) return;
    const abort = new AbortController();
    this.active = { ...this.active, [runId]: { abort, progress: 0 } };
    this.setError(runId, null);
    try {
      const { status } = await this.root.api.uploadVideo(runId, video, {
        signal: abort.signal,
        onUploadProgress: (progress) =>
          runInAction(() => {
            if (this.active[runId]?.abort === abort) this.active = { ...this.active, [runId]: { abort, progress } };
          }),
      });
      if (abort.signal.aborted) return;
      runInAction(() => {
        this.remove(runId);
        this.root.project.onUploadFinished(runId, status);
      });
      await this.root.meta.recordUpload(runId);
      void this.root.projects.load(true);
    } catch (error) {
      if (isAbortError(error) || abort.signal.aborted) return;
      const message =
        error instanceof ApiError && error.status === 413
          ? VIDEO_TOO_LARGE
          : errorMessage(error, 'Video upload failed. Please try again.');
      runInAction(() => {
        this.remove(runId);
        this.setError(runId, message);
        this.root.project.onUploadFailed(runId, message);
      });
    }
  }

  private remove(runId: string) {
    const { [runId]: _removed, ...rest } = this.active;
    this.active = rest;
  }

  private setError(runId: string, message: string | null) {
    const { [runId]: _previous, ...rest } = this.errors;
    this.errors = message ? { ...rest, [runId]: message } : rest;
  }
}
