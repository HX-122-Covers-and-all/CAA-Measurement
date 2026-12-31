import { makeAutoObservable, observableRef, runInAction } from 'mobx';
import { errorMessage } from '@/services/http';
import { videoFileError } from '@/utils/videoFile';
import type { RootStore } from './RootStore';

const MAX_NAME_LENGTH = 255;
const NAME_CHECK_LIMIT = 100;

/** State of the "New project" dialog: project name, its video and project creation. */
export class NewProjectFormStore {
  isOpen = false;
  name = '';
  video: File | null = null;
  isSubmitting = false;
  submitError: string | null = null;

  /** One key per filled-in form: a repeated try never creates a second project. */
  private idempotencyKey = '';
  /** The server may already have this form's project, although its answer was lost. */
  private wasSent = false;
  private readonly root: RootStore;

  constructor(root: RootStore) {
    this.root = root;
    makeAutoObservable<this, 'root' | 'idempotencyKey' | 'wasSent'>(
      this,
      { root: false, video: observableRef, idempotencyKey: false, wasSent: false },
      { autoBind: true },
    );
  }

  get trimmedName(): string {
    return this.name.trim();
  }

  get nameError(): string | null {
    return this.trimmedName.length > MAX_NAME_LENGTH ? `Use ${MAX_NAME_LENGTH} characters or fewer.` : null;
  }

  get videoError(): string | null {
    return this.video && videoFileError(this.video);
  }

  get canSubmit(): boolean {
    return this.trimmedName.length > 0 && !this.nameError && !!this.video && !this.videoError && !this.isSubmitting;
  }

  open() {
    this.reset();
    this.isOpen = true;
  }

  close() {
    if (this.isSubmitting) return;
    this.isOpen = false;
    this.reset();
  }

  setName(value: string) {
    this.name = value;
    this.formChanged();
  }

  setVideo(file: File) {
    this.video = file;
    this.formChanged();
  }

  /** Creates the project, starts its upload in the background and returns its run id. */
  async submit(): Promise<string | null> {
    const { video } = this;
    if (!this.canSubmit || !video) return null;
    this.isSubmitting = true;
    this.submitError = null;

    try {
      if (!this.wasSent && (await this.isNameTaken(this.trimmedName))) {
        runInAction(() => {
          this.isSubmitting = false;
          this.submitError = `A project named "${this.trimmedName}" already exists. Choose a different name.`;
        });
        return null;
      }
      this.wasSent = true;
      const { run_id, upload } = await this.root.api.create(this.trimmedName, video, this.idempotencyKey);
      if (upload) void this.root.uploads.start(run_id, upload.attempt_id, video, upload.links);
      runInAction(() => {
        this.isSubmitting = false;
        this.close();
      });
      return run_id;
    } catch (error) {
      runInAction(() => {
        this.isSubmitting = false;
        this.submitError = errorMessage(error, 'Could not create the project.');
      });
      return null;
    }
  }

  /** Names are compared ignoring case and surrounding spaces. */
  private async isNameTaken(name: string): Promise<boolean> {
    const key = name.toLowerCase();
    const { items } = await this.root.api.list({ project_name: name, limit: NAME_CHECK_LIMIT });
    return items.some((item) => item.project_name.trim().toLowerCase() === key);
  }

  private reset() {
    this.name = '';
    this.video = null;
    this.submitError = null;
    this.formChanged();
  }

  private formChanged() {
    this.idempotencyKey = crypto.randomUUID();
    this.wasSent = false;
  }
}
