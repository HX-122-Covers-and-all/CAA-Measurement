import { makeAutoObservable, runInAction } from 'mobx';
import { ApiError, errorMessage, isAbortError } from '@/services/http';
import type { Health, RunDetail, RunStatus, VideoStatus } from '@/types/api';
import { SAVE_VERSION, type SavedMeasurementData } from '@/types/projectFile';
import { downloadBlob, downloadFromUrl, toFileStem } from '@/utils/download';
import { exportModel, type ModelFormat } from '@/utils/modelExport';
import { buildProjectFile, parseProjectFile } from '@/utils/projectFile';
import { videoFileError } from '@/utils/videoFile';
import type { RootStore } from './RootStore';

const ACTIVE_RUN_KEY = 'itwin.activeRun';
const POLL_INTERVAL_MS = 4000;
const MAX_POLL_FAILURES = 15;

const PROCESSING_LABELS: Record<string, string> = {
  queued: 'Waiting in queue…',
  starting: 'Starting…',
  extracting_frames: 'Reading the video…',
  preparing: 'Preparing video frames…',
  aerotriangulation: 'Aligning the images…',
  reconstruction: 'Building the 3D model…',
  converting: 'Finishing the model…',
};

function waitForNextPoll(signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Polling cancelled', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, POLL_INTERVAL_MS);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Polling cancelled', 'AbortError'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

/** The project (backend "run") open in the workspace: loading, video processing and saving. */
export class ProjectStore {
  runId: string | null = null;
  name = '';
  status: RunStatus | null = null;
  savedAt: string | null = null;

  isOpening = false;
  openError: string | null = null;

  uploadError: string | null = null;
  processingStage: string | null = null;
  processingProgress: number | null = null;

  captureAvailable = false;
  captureMessage: string | null = null;
  isCheckingHealth = false;

  isSaving = false;
  saveError: string | null = null;
  isChangedElsewhere = false;
  private missedSyncs = 0;
  isCompleting = false;
  completeError: string | null = null;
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
  /** Snapshot of the data at the last save/open, used to detect unsaved changes. */
  private savedSnapshot: string | null = null;
  private processingAbort: AbortController | null = null;
  private healthRequest: Promise<void> | null = null;

  private readonly root: RootStore;

  constructor(root: RootStore) {
    this.root = root;
    makeAutoObservable<
      this,
      'root' | 'processingAbort' | 'healthRequest'
    >(
      this,
      {
        root: false,
        processingAbort: false,
        healthRequest: false,
      },
      { autoBind: true },
    );
  }

  get syncError(): string | null {
    if (this.missedSyncs < 2 || !this.runId) return null;
    return this.root.meta.loadErrors[this.runId] ?? 'The backend does not answer.';
  }

  get isViewOnly(): boolean {
    return !this.root.isTestData && this.root.auth.isViewer;
  }

  get canComplete(): boolean {
    return !this.root.isTestData && !this.isViewOnly && !this.isCompleted;
  }

  get isCompleted(): boolean {
    return this.hasBeenSaved && this.root.meta.get(this.runId).completedAt !== null;
  }

  get completeBlocker(): string | null {
    const { measurements } = this.root;
    if (measurements.items.length === 0) return 'Add at least one measurement to complete the project';
    if (measurements.hasUnmeasured) return 'Finish or delete the measurement that has no dimension yet';
    if (this.isSaving || this.hasUnsavedChanges || !this.hasBeenSaved) return 'Save your changes to complete the project';
    return null;
  }

  get isUploading(): boolean {
    return this.root.uploads.isUploading(this.runId);
  }

  get isProcessing(): boolean {
    return this.status === 'queued' || this.status === 'processing';
  }

  get canUploadVideo(): boolean {
    return (
      this.captureAvailable &&
      !this.isUploading &&
      !this.isProcessing &&
      !this.isOpening
    );
  }

  private get measurementData(): SavedMeasurementData {
    const { measurements, nextColorIndex } = this.root.measurements.toJSON();
    return { version: SAVE_VERSION, calibration: this.root.calibration.toJSON(), measurements, nextColorIndex };
  }

  private get snapshot(): string {
    return JSON.stringify([this.measurementData, this.root.workspace.displayUnit]);
  }

  get hasUnsavedChanges(): boolean {
    return !this.isViewOnly && this.root.model.isLoaded && this.savedSnapshot !== null && this.snapshot !== this.savedSnapshot;
  }

  get hasBeenSaved(): boolean {
    return this.status === 'saved';
  }

  get canSave(): boolean {
    return !this.isViewOnly && this.root.model.isLoaded && !this.isSaving && (this.hasUnsavedChanges || !this.hasBeenSaved);
  }

  get uploadStage(): { index: number; percent: number | null; label: string } | null {
    if (this.isUploading) {
      return { index: 0, percent: this.root.uploads.progress(this.runId), label: 'Uploading video' };
    }
    if (this.isProcessing) {
      const stage = this.processingStage ?? (this.status === 'queued' ? 'queued' : 'starting');
      return {
        index: 1,
        percent: this.status === 'queued' ? 0 : this.processingProgress,
        label: PROCESSING_LABELS[stage] ?? stage.replaceAll('_', ' '),
      };
    }
    const { model } = this.root;
    if (model.url && !model.isLoaded && !model.error) {
      return { index: 2, percent: model.loadProgress, label: 'Loading the 3D model…' };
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

  async checkHealth() {
    if (this.healthRequest) return this.healthRequest;
    this.isCheckingHealth = true;
    this.captureMessage = null;
    const request = this.root.api
      .health()
      .then(({ capture }: Health) => {
        runInAction(() => {
          this.captureAvailable = capture.available;
          this.captureMessage = capture.available
            ? null
            : capture.message ?? `Video processing is unavailable${capture.code ? ` (${capture.code})` : '.'}`;
        });
      })
      .catch((error: unknown) => {
        runInAction(() => {
          this.captureAvailable = false;
          this.captureMessage = errorMessage(error, 'Could not check video processing availability.');
        });
      })
      .finally(() => {
        runInAction(() => {
          this.isCheckingHealth = false;
          this.healthRequest = null;
        });
      });
    this.healthRequest = request;
    return request;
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
    this.isOpening = true;

    try {
      const { run, saved } = await this.fetchSaved(await this.root.api.get(runId));
      if (token !== this.openCount) return;

      runInAction(() => {
        const { model, workspace } = this.root;
        this.applyRunDetails(run);
        if (saved) {
          // The unit first: a calibration being edited is shown in it.
          if (saved.displayUnit) workspace.setDisplayUnit(saved.displayUnit);
          this.loadSaved(saved.data);
          this.pendingFrameMigration = saved.data.version < SAVE_VERSION;
        }
        if (run.glb_url && model.url !== run.glb_url) model.load(run.glb_url);
        workspace.showInitialStep();
        this.markSaved();
        this.isOpening = false;
      });
      if (this.isProcessing) {
        this.saveActiveRun(true);
        this.startPolling(runId);
      } else if (!this.isViewOnly && run.status === 'converted' && run.glb_url && !this.pendingFrameMigration) {
        // The model finished while the project was closed: keep it in History.
        void this.save();
      }
    } catch (error) {
      runInAction(() => {
        if (token !== this.openCount) return;
        this.openError = errorMessage(error, 'Could not open this project.');
        this.isOpening = false;
      });
    }
  }

  async sync(runId: string) {
    const latest = await this.root.meta.load(runId);
    runInAction(() => {
      this.missedSyncs = latest ? 0 : this.missedSyncs + 1;
    });
    if (!latest?.json_url || !this.isOutdated(latest)) return;
    if (this.isBusy) {
      this.isChangedElsewhere = true;
      return;
    }
    try {
      const { run, saved } = await this.fetchSaved(latest);
      runInAction(() => {
        // Something changed here while loading, try next time
        if (!saved || !this.isOutdated(run) || this.isBusy) return;
        this.status = run.status;
        this.savedAt = run.saved_at;
        this.isChangedElsewhere = false;
        this.loadSaved(saved.data);
        this.root.measurements.recomputeSlices();
        this.root.history.clear();
        this.markSaved();
      });
    } catch {
      /* tried again on the next sync */
    }
  }

  private isOutdated(run: RunDetail): boolean {
    if (this.runId !== run.run_id || this.isOpening || this.isSaving || !this.root.model.isLoaded) return false;
    return Date.parse(run.saved_at ?? '') > (this.savedAt ? Date.parse(this.savedAt) : 0);
  }

  /** Loading now would lose the user's work. */
  private get isBusy(): boolean {
    const { workspace, measurements, viewer } = this.root;
    if (this.isViewOnly) return false;
    return this.hasUnsavedChanges || measurements.isPlacing || viewer.isDragging || workspace.step === 'calibrate';
  }

  private loadSaved(data: SavedMeasurementData) {
    this.root.calibration.load(data.calibration);
    this.root.measurements.load(data.measurements, data.nextColorIndex);
  }

  /** Tries once more, because the file link can expire. */
  private async fetchSaved(run: RunDetail) {
    const { api } = this.root;
    if (!run.json_url) return { run, saved: null };
    try {
      return { run, saved: parseProjectFile(await api.fetchProjectFile(run.json_url)) };
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 403) throw error;
      const again = await api.get(run.run_id);
      if (!again.json_url) throw error;
      return { run: again, saved: parseProjectFile(await api.fetchProjectFile(again.json_url)) };
    }
  }

  askToComplete() {
    if (this.completeBlocker) return;
    this.root.ui.askConfirm({
      title: `Mark ${this.name} as complete?`,
      description:
        'All measurements are recorded and saved. The project will move to Completed on the dashboard. You can reopen it later.',
      confirmLabel: 'Mark as complete',
      onConfirm: () => void this.setCompleted(true),
    });
  }

  reopen() {
    return this.setCompleted(false);
  }

  private async setCompleted(isComplete: boolean) {
    const runId = this.runId;
    if (!runId || this.isCompleting) return;
    const { meta, auth } = this.root;
    this.isCompleting = true;
    this.completeError = null;
    try {
      await (isComplete ? meta.complete(runId, auth.user?.id ?? null) : meta.reopen(runId));
    } catch (error) {
      runInAction(() => {
        if (this.runId === runId) this.completeError = errorMessage(error, 'Could not change the project.');
      });
    } finally {
      runInAction(() => {
        this.isCompleting = false;
      });
    }
  }

  async uploadFile(file: File) {
    const fileError = videoFileError(file);
    if (fileError) {
      this.uploadError = fileError;
      return;
    }
    if (!this.canUploadVideo) {
      this.uploadError =
        this.captureMessage ?? 'Video processing is unavailable. Please try again later.';
      return;
    }
    if (!this.runId) return;
    this.uploadError = null;
    await this.root.uploads.start(this.runId, file);
  }

  cancelUpload() {
    if (this.runId) this.root.uploads.cancel(this.runId);
  }

  /** The open project's video has arrived: follow the model being made from it. */
  onUploadFinished(runId: string, status: RunStatus) {
    if (this.runId !== runId) return;
    this.status = status;
    this.processingStage = 'queued';
    this.processingProgress = 0;
    this.saveActiveRun(true);
    this.startPolling(runId);
  }

  onUploadFailed(runId: string, message: string) {
    if (this.runId === runId) this.uploadError = message;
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
    if (!runId || this.isSaving || this.isViewOnly) return;
    if (this.isChangedElsewhere) {
      this.root.ui.askConfirm({
        title: 'Someone else saved this project',
        description: 'Saving now replaces their dimensions with yours. To see theirs first, cancel and reload the page.',
        confirmLabel: 'Replace theirs',
        tone: 'danger',
        onConfirm: () => {
          runInAction(() => {
            this.isChangedElsewhere = false;
          });
          void this.save();
        },
      });
      return;
    }
    const snapshot = this.snapshot;
    const file = buildProjectFile(this.name, this.measurementData, this.root.workspace.displayUnit);
    this.isSaving = true;
    this.saveError = null;
    this.completeError = null;

    try {
      const response = await this.root.api.save(runId, file);
      runInAction(() => {
        if (this.runId !== runId) return;
        this.status = response.status;
        this.savedAt = response.saved_at;
        this.savedSnapshot = snapshot;
      });
      // The backend may have reopened the project
      if (!this.root.isTestData) await this.root.meta.load(runId);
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
    this.stopPolling();
    this.saveActiveRun(false);
    this.runId = null;
    this.name = '';
    this.status = null;
    this.savedAt = null;
    this.isOpening = false;
    this.openError = null;
    this.uploadError = null;
    this.processingStage = null;
    this.processingProgress = null;
    this.saveError = null;
    this.isChangedElsewhere = false;
    this.missedSyncs = 0;
    this.isCompleting = false;
    this.completeError = null;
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

          if (run.status === 'converted' || run.status === 'saved') {
            runInAction(() => {
              if (run.glb_url && this.root.model.url !== run.glb_url) this.root.model.load(run.glb_url);
              this.uploadError = null;
              this.markSaved();
            });
            this.saveActiveRun(false);
            if (run.status === 'converted') await this.save();
            return;
          }
          if (run.status === 'failed') {
            runInAction(() => {
              this.uploadError = run.error ?? '3D model creation failed. Upload another video to try again.';
            });
            this.saveActiveRun(false);
            return;
          }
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

        await waitForNextPoll(abort.signal);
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
    this.savedAt = run.saved_at;
    this.uploadError = run.status === 'failed' ? run.error : null;
    this.processingStage = run.stage;
    this.processingProgress = run.progress;
    this.applyVideoDetails(run);
  }

  private applyVideoDetails(run: RunDetail) {
    this.videoStatus = run.video_status ?? null;
    this.videoUrl = run.video_status === 'stored' ? run.video_url : null;
  }

  private saveActiveRun(active: boolean) {
    try {
      if (active && this.runId) {
        localStorage.setItem(ACTIVE_RUN_KEY, this.runId);
      } else if (this.runId && localStorage.getItem(ACTIVE_RUN_KEY) === this.runId) {
        localStorage.removeItem(ACTIVE_RUN_KEY);
      }
    } catch (error) {
      this.uploadError = errorMessage(error, 'Could not save this run for progress recovery.');
    }
  }

  private markSaved() {
    this.savedSnapshot = this.snapshot;
  }
}
