import { makeAutoObservable, runInAction } from 'mobx';
import { errorMessage, isAbortError } from '@/services/http';
import { isProcessingStatus, type RunDetail, type RunStatus, type VideoAttempt, type VideoStatus } from '@/types/api';
import { SAVE_VERSION, type SavedMeasurementData } from '@/types/projectFile';
import { downloadBlob, downloadFromUrl, toFileStem } from '@/utils/download';
import { exportModel, type ModelFormat } from '@/utils/modelExport';
import { pollDelay, waitForNextPoll } from '@/utils/polling';
import { buildProjectFile, parseProjectFile } from '@/utils/projectFile';
import { videoFileError } from '@/utils/videoFile';
import type { RootStore } from './RootStore';

const MAX_POLL_FAILURES = 15;

const PROCESSING_LABELS: Partial<Record<RunStatus, string>> = {
  uploaded: 'Waiting for processing…',
  extracting: 'Reading the video…',
  validating: 'Checking the video frames…',
  queued: 'Waiting in queue…',
  processing: 'Building the 3D model…',
};

/** The server does not say why a video failed. */
function videoProblem({ status, glb_url }: RunDetail): string | null {
  if (status === 'failed') return 'The 3D model could not be created from this video. Please upload another video.';
  if ((status === 'converted' || status === 'saved') && !glb_url) {
    return 'The 3D model is ready, but its file cannot be loaded right now. Please open the project again later.';
  }
  return null;
}

/** The project (backend "run") open in the workspace: loading, video processing and saving. */
export class ProjectStore {
  runId: string | null = null;
  name = '';
  status: RunStatus | null = null;

  isOpening = false;
  openError: string | null = null;

  /** The newest video. */
  attempt: VideoAttempt | null = null;
  uploadError: string | null = null;
  /** The server is starting or cancelling a video. */
  isChangingVideo = false;

  isSaving = false;
  saveError: string | null = null;
  isDownloadingModel = false;
  downloadError: string | null = null;
  /** Set when an older save is open: its points are remapped once the model is oriented. */
  pendingFrameMigration = false;

  videoStatus: VideoStatus | null = null;
  videoUrl: string | null = null;
  isLoadingVideo = false;
  videoError: string | null = null;
  /** Incremented on every open so a superseded open never writes into the store. */
  private openCount = 0;
  /** False after the user left the project page: then nothing may poll. */
  private isShown = false;
  /** Snapshot of the data at the last save/open, used to detect unsaved changes. */
  private savedSnapshot: string | null = null;
  private processingAbort: AbortController | null = null;

  private readonly root: RootStore;

  constructor(root: RootStore) {
    this.root = root;
    makeAutoObservable<this, 'root' | 'processingAbort'>(
      this,
      { root: false, processingAbort: false },
      { autoBind: true },
    );
  }

  private get upload() {
    return this.root.uploads.get(this.runId);
  }

  get isUploading(): boolean {
    return this.upload?.error === null;
  }

  get isProcessing(): boolean {
    return isProcessingStatus(this.status);
  }

  /** An upload that stopped halfway, here or in an earlier visit. */
  get isUploadPaused(): boolean {
    return !this.isUploading && (this.upload !== null || this.status === 'uploading');
  }

  /** The file is still in memory, so the upload can continue without choosing it again. */
  get canRetryUpload(): boolean {
    return this.isUploadPaused && this.upload !== null;
  }

  get canUploadVideo(): boolean {
    return !this.isUploading && !this.isProcessing && !this.isOpening && !this.isChangingVideo;
  }

  /** What went wrong with the video, if anything. */
  get uploadMessage(): string | null {
    return this.uploadError ?? this.upload?.error ?? null;
  }

  private get measurementData(): SavedMeasurementData {
    const { measurements, nextColorIndex } = this.root.measurements.toJSON();
    return { version: SAVE_VERSION, calibration: this.root.calibration.toJSON(), measurements, nextColorIndex };
  }

  private get snapshot(): string {
    return JSON.stringify([this.measurementData, this.root.workspace.displayUnit]);
  }

  get hasUnsavedChanges(): boolean {
    return this.root.model.isLoaded && this.savedSnapshot !== null && this.snapshot !== this.savedSnapshot;
  }

  get hasBeenSaved(): boolean {
    return this.status === 'saved';
  }

  get canSave(): boolean {
    return this.root.model.isLoaded && !this.isSaving && (this.hasUnsavedChanges || !this.hasBeenSaved);
  }

  get uploadStage(): { index: number; percent: number | null; label: string } | null {
    const { model } = this.root;
    // First, because a project can have a finished model and a newer video in progress.
    if (model.url && !model.isLoaded && !model.error) {
      return { index: 2, percent: model.loadProgress, label: 'Loading the 3D model…' };
    }
    if (this.isUploading) {
      return { index: 0, percent: this.upload?.percent ?? 0, label: 'Uploading video…' };
    }
    if (this.isProcessing) {
      // The server does not report a percentage.
      return { index: 1, percent: null, label: (this.status && PROCESSING_LABELS[this.status]) ?? 'Processing…' };
    }
    return null;
  }

  /**
   * Fetches a fresh link to the original video (links expire). Called on demand only —
   * the video is never polled for.
   */
  async refreshVideo() {
    const runId = this.runId;
    if (!runId || this.isLoadingVideo) return;
    this.isLoadingVideo = true;
    this.videoError = null;
    try {
      const run = await this.root.api.get(runId);
      runInAction(() => {
        if (this.runId === runId) this.applyVideoDetails(run);
      });
    } catch (error) {
      runInAction(() => {
        if (this.runId === runId) this.videoError = errorMessage(error, 'Could not load the original video.');
      });
    } finally {
      runInAction(() => {
        if (this.runId === runId) this.isLoadingVideo = false;
      });
    }
  }

  get canDownloadModel(): boolean {
    return this.root.model.isLoaded && this.root.model.url !== null && !this.isDownloadingModel;
  }

  async downloadModel(format: ModelFormat = 'glb') {
    const { url, scene } = this.root.model;
    if (!url || this.isDownloadingModel) return;
    const fileName = `${toFileStem(this.name)}.${format}`;
    this.isDownloadingModel = true;
    this.downloadError = null;
    try {
      if (format === 'glb') {
        await downloadFromUrl(fileName, url);
      } else {
        if (!scene) throw new Error('The 3D model is not loaded yet.');
        downloadBlob(fileName, await exportModel(scene, format));
      }
    } catch (error) {
      runInAction(() => {
        this.downloadError = errorMessage(error, `Could not export the model as .${format}.`);
      });
    } finally {
      runInAction(() => {
        this.isDownloadingModel = false;
      });
    }
  }

  async open(runId: string) {
    // Always rebuild from the server: the UI must match this project, not whatever was left on screen.
    this.close();
    const token = ++this.openCount;
    this.runId = runId;
    this.isShown = true;
    this.isOpening = true;

    try {
      const run = await this.root.api.get(runId);
      const saved = parseProjectFile(await this.root.api.fetchProjectFile(run));
      if (token !== this.openCount) return;

      runInAction(() => {
        const { model, calibration, measurements, workspace } = this.root;
        this.applyRunDetails(run);
        if (saved) {
          calibration.load(saved.data.calibration);
          measurements.load(saved.data.measurements, saved.data.nextColorIndex);
          if (saved.displayUnit) workspace.setDisplayUnit(saved.displayUnit);
          this.pendingFrameMigration = saved.data.version < SAVE_VERSION;
        }
        if (run.glb_url && model.url !== run.glb_url) model.load(run.glb_url);
        workspace.showInitialStep();
        this.markSaved();
        this.isOpening = false;
      });
      // With a model on screen, a newer video shows its own model the next time the project is opened.
      if (this.isProcessing && !run.glb_url) this.startPolling(runId);
    } catch (error) {
      runInAction(() => {
        if (token !== this.openCount) return;
        this.openError = errorMessage(error, 'Could not open this project.');
        this.isOpening = false;
      });
    }
  }

  /** Starts a new video. The server cancels an upload that was not finished. */
  async uploadFile(file: File) {
    const runId = this.runId;
    if (!runId || !this.canUploadVideo) return;
    this.uploadError = videoFileError(file);
    if (this.uploadError) return;
    this.root.uploads.stop(runId);
    this.isChangingVideo = true;
    try {
      const attemptId = await this.root.api.startUpload(runId, file);
      runInAction(() => {
        if (this.runId === runId) {
          this.status = 'uploading';
          this.attempt = { attempt_id: attemptId, filename: file.name.trim(), size_bytes: file.size };
        }
      });
      void this.root.uploads.start(runId, attemptId, file);
    } catch (error) {
      runInAction(() => {
        if (this.runId === runId) this.uploadError = errorMessage(error, 'Could not start the upload.');
      });
    } finally {
      runInAction(() => {
        if (this.runId === runId) this.isChangingVideo = false;
      });
    }
  }

  /** Continues an upload from an earlier visit. The user has to choose the same file again. */
  continueUpload(file: File) {
    const { runId, attempt } = this;
    if (!runId || !attempt || !this.canUploadVideo) return;
    if (file.name.trim() !== attempt.filename || file.size !== attempt.size_bytes) {
      this.uploadError = `This is a different file. Please choose ${attempt.filename}.`;
      return;
    }
    this.uploadError = null;
    void this.root.uploads.start(runId, attempt.attempt_id, file);
  }

  retryUpload() {
    this.uploadError = null;
    if (this.runId) this.root.uploads.retry(this.runId);
  }

  /** Called when the last part has arrived and the server has started to work. */
  onVideoUploaded(runId: string) {
    if (this.runId !== runId || !this.isShown) return;
    if (this.isOpening) {
      // The answer on its way may still say "uploading".
      void this.open(runId);
      return;
    }
    this.status = 'uploaded';
    this.startPolling(runId);
  }

  /** Stops the upload or the processing of the newest video. */
  async cancelVideo() {
    const { runId } = this;
    const attemptId = this.upload?.attemptId ?? this.attempt?.attempt_id;
    if (!runId || !attemptId || this.isChangingVideo) return;
    this.isChangingVideo = true;
    this.root.uploads.stop(runId);
    this.stopPolling();
    let failure: string | null = null;
    try {
      await this.root.api.cancelVideo(runId, attemptId);
    } catch (error) {
      failure = errorMessage(error, 'Could not cancel the video.');
    }
    if (this.runId !== runId || !this.isShown) return;
    await this.open(runId);
    runInAction(() => {
      if (failure && this.runId === runId) this.uploadError = failure;
    });
  }

  /** The user left the project page. Uploads continue; opening the project again starts fresh. */
  leave() {
    this.isShown = false;
    this.openCount++; // an answer on its way must not start polling
    this.stopPolling();
  }

  stopPolling() {
    this.processingAbort?.abort();
    this.processingAbort = null;
  }

  retryProcessing() {
    if (!this.runId || !this.isProcessing) return;
    this.uploadError = null;
    this.startPolling(this.runId);
  }

  async save() {
    const runId = this.runId;
    const modelUrl = this.root.model.url;
    if (!runId || !modelUrl || this.isSaving) return;
    const snapshot = this.snapshot;
    const file = buildProjectFile(this.name, this.measurementData, this.root.workspace.displayUnit);
    this.isSaving = true;
    this.saveError = null;

    try {
      const response = await this.root.api.save(runId, file, modelUrl);
      runInAction(() => {
        this.status = response.status;
        this.savedSnapshot = snapshot;
      });
    } catch (error) {
      runInAction(() => {
        this.saveError = errorMessage(error, 'Could not save the project.');
      });
    } finally {
      runInAction(() => {
        this.isSaving = false;
      });
    }
  }

  /** Called once the older save's points have been remapped onto the oriented model. */
  finishFrameMigration() {
    this.pendingFrameMigration = false;
  }

  /** Clears the open project and everything shown in the workspace. */
  close() {
    // Uploads are in VideoUploadStore: they continue in the background.
    this.stopPolling();
    this.runId = null;
    this.name = '';
    this.status = null;
    this.isOpening = false;
    this.openError = null;
    this.attempt = null;
    this.uploadError = null;
    this.isChangingVideo = false;
    this.saveError = null;
    this.downloadError = null;
    this.savedSnapshot = null;
    this.pendingFrameMigration = false;
    this.videoStatus = null;
    this.videoUrl = null;
    this.isLoadingVideo = false;
    this.videoError = null;

    const { ui, model, calibration, measurements, viewer, workspace, history } = this.root;
    ui.reset();
    model.reset();
    calibration.reset();
    measurements.reset();
    viewer.reset();
    workspace.reset();
    history.clear();
  }

  private startPolling(runId: string) {
    if (this.processingAbort) return;
    const abort = new AbortController();
    this.processingAbort = abort;
    void this.pollForModel(runId, abort);
  }

  private async pollForModel(runId: string, abort: AbortController) {
    let failures = 0;
    try {
      while (!abort.signal.aborted && this.runId === runId) {
        try {
          const run = await this.root.api.get(runId, abort.signal);
          if (abort.signal.aborted || this.runId !== runId) return;
          failures = 0;
          runInAction(() => this.applyRunDetails(run));

          if (run.glb_url) {
            // Opening shows the new model, with the calibration that belongs to it.
            void this.open(runId);
            return;
          }
          if (!this.isProcessing) return;
        } catch (error) {
          if (isAbortError(error) || abort.signal.aborted) return;
          failures += 1;
          if (failures > MAX_POLL_FAILURES) {
            runInAction(() => {
              this.uploadError = errorMessage(error, 'Could not check model creation progress. Retry the status check.');
            });
            return;
          }
        }

        const delay = pollDelay(this.status);
        if (delay === null) return;
        await waitForNextPoll(delay, abort.signal);
      }
    } catch (error) {
      if (!isAbortError(error)) {
        runInAction(() => {
          this.uploadError = errorMessage(error, 'Could not continue checking model creation progress.');
        });
      }
    } finally {
      if (this.processingAbort === abort) this.processingAbort = null;
    }
  }

  private applyRunDetails(run: RunDetail) {
    this.name = run.project_name;
    this.status = run.status;
    this.attempt = run.attempt;
    this.uploadError = videoProblem(run);
    this.applyVideoDetails(run);
  }

  private applyVideoDetails(run: RunDetail) {
    this.videoStatus = run.video_status ?? null;
    this.videoUrl = run.video_status === 'stored' ? run.video_url : null;
  }

  private markSaved() {
    this.savedSnapshot = this.snapshot;
  }
}
